import { returns } from "./annual-history.ts";
import { historyPeriod, mixes, mixReturns, retirementSchema, type Retirement } from "./retirement.ts";

const hundred = BigInt(100);
const scale = BigInt(100000); // Portfolio returns have three decimal places in percent.
function cents(value: string) {
  const [whole, fraction = ""] = value.replaceAll(",", "").split(".");
  return BigInt(whole) * hundred + BigInt(fraction.padEnd(2, "0"));
}

// Withdraw first. Round the non-negative closing balance to the nearest cent.
function drawdown(opening: bigint, requested: bigint, rates: number[], start: number) {
  let balance = opening;
  const years = rates.map((rate, index) => {
    const before = balance;
    const drawn = before < requested ? before : requested;
    const invested = before - drawn;
    const multiplier = scale + BigInt(Math.round(rate * 1000));
    balance = (invested * multiplier + scale / BigInt(2)) / scale;
    return { year: start + index, before, drawn, growth: balance - invested,
      closing: balance, shortfall: requested - drawn };
  });
  return { years, balance, firstGap: years.find(y => y.shortfall > BigInt(0)) };
}

export type Outcome = ReturnType<typeof drawdown>;

function worse(a: Outcome, b: Outcome) {
  if (!a.firstGap) return !b.firstGap && a.balance < b.balance;
  if (!b.firstGap) return true;
  return a.firstGap.year === b.firstGap.year
    ? a.firstGap.shortfall > b.firstGap.shortfall
    : a.firstGap.year < b.firstGap.year;
}

export function fixedProjection(input: Retirement) {
  const { fixedRate, startYear, years, startingSavings, annualWithdrawal } = retirementSchema.parse(input);
  if (!fixedRate || !startYear || !years) return null;
  const rate = Number(fixedRate);
  const count = Number(years);
  const outcome = startingSavings && annualWithdrawal
    ? drawdown(cents(startingSavings), cents(annualWithdrawal), Array(count).fill(rate), Number(startYear))
    : null;
  return { rate, cumulative: ((1 + rate / 100) ** count - 1) * 100, outcome };
}

export function historicalSavings(input: Retirement) {
  const settings = retirementSchema.parse(input);
  const { startingSavings, annualWithdrawal, startYear, years } = settings;
  if (!startingSavings || !annualWithdrawal || !startYear || !years) return null;
  const { first, starts } = historyPeriod(settings);
  if (starts.length === 0) return null;
  const opening = cents(startingSavings);
  const requested = cents(annualWithdrawal);
  const windows = starts.map(source => {
    // historyPeriod returns only contiguous periods with both index returns.
    const rates = Array.from({ length: Number(years) }, (_, i) => mixReturns(...returns[source + i]!));
    const outcomes = mixes.map((_, i) => drawdown(opening, requested, rates.map(r => r[i]), Number(startYear)));
    return { source, outcomes };
  });
  const selected = windows.find(w => w.source === first)!;
  const results = mixes.map((mix, i) => {
    const worst = windows.reduce((a, b) => worse(b.outcomes[i], a.outcomes[i]) ? b : a);
    return { mix, selected: selected.outcomes[i], worst: worst.outcomes[i], source: worst.source };
  });
  return { count: windows.length, results };
}
