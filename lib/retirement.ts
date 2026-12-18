import { z } from "zod";
import { returns, schedules, type Bands, type Schedule } from "./annual-history.ts";

export const MAX_YEARS = 35;
export const FIRST_YEAR = Math.min(...Object.keys(returns).map(Number));
export const LAST_MARKET = Math.max(...Object.keys(returns).map(Number));
export const LAST_TAX = Math.max(...Object.keys(schedules).map(Number));
const year = z.string().refine(s => s === "" || /^[1-9]\d{3}$/.test(s), "Enter a four-digit year.");
const amount = z.string().refine(s => s === "" || /^(?:\d{1,12}|\d{1,3}(?:,\d{3}){1,3})(?:\.\d{1,2})?$/.test(s),
  "Enter a non-negative CAD amount with up to two decimal places.");
export const retirementSchema = z.object({
  // Accept previously saved average-mode plans without importing a rate.
  comparison: z.enum(["replay", "fixed", "average25"]).transform(mode =>
    mode === "average25" ? "fixed" as const : mode).optional(),
  fixedRate: z.string().refine(s => s === "" || (/^-?(?:\d{1,3}(?:\.\d{1,2})?|\.\d{1,2})$/.test(s) && Number(s) >= -100),
    "Use a rate from −100 to 999.99 with up to two decimal places.").optional(),
  startingSavings: amount.optional(),
  annualWithdrawal: amount.optional(),
  startYear: year,
  years: z.string().refine(s => s === "" || (/^[1-9]\d?$/.test(s) && Number(s) <= MAX_YEARS), "Enter 1 to 35 whole years."),
  historyYear: year,
  income: z.string().refine(s => s === "" || /^\d{1,12}(\.\d{1,2})?$/.test(s), "Enter a non-negative CAD amount with up to two decimal places."),
}).strict().superRefine((value, ctx) => {
  for (const key of ["startYear", "historyYear"] as const) {
    if (value[key] && Number(value[key]) + Number(value.years) - 1 > 9999)
      ctx.addIssue({ code: "custom", path: [key], message: "The last year must be 9999 or earlier." });
  }
});
export type Retirement = z.infer<typeof retirementSchema>;
export const emptyRetirement: Retirement = { startYear: "", years: "", historyYear: "", income: "" };
export const mixes = [60, 70, 80] as const;

// Only offer uninterrupted periods of the requested length. Newest first.
export function historyStarts(years: number) {
  if (!Number.isInteger(years) || years < 1 || years > MAX_YEARS) return [];
  const starts: number[] = [];
  let consecutive = 0;
  for (let year = LAST_MARKET; year >= FIRST_YEAR; year--) {
    consecutive = returns[year] ? consecutive + 1 : 0;
    if (consecutive >= years) starts.push(year);
  }
  return starts;
}

export function historyPeriod(settings: Retirement) {
  const starts = historyStarts(Number(settings.years));
  const start = Number(settings.startYear);
  // Preserve completed historical comparisons. Future plans use the latest full period.
  const automatic = starts.includes(start) ? start : starts[0];
  const custom = Number(settings.historyYear);
  const unavailable = settings.historyYear !== "" && !starts.includes(custom);
  return { starts, automatic, unavailable,
    first: settings.historyYear && !unavailable ? custom : automatic };
}

export function mixReturns(tsx: number, bonds: number) {
  // Inputs have two decimals. Retain the weighted result until display.
  return mixes.map(weight =>
    (Math.round(tsx * 100) * weight + Math.round(bonds * 100) * (100 - weight)) / 10000);
}

// Calculate in cents and basis points, rounding each jurisdiction to cents once.
function bracketUnits(cents: bigint, bands: Bands) {
  let units = BigInt(0), lower = BigInt(0);
  for (const [i, rate] of bands.rates.entries()) {
    const ceiling = bands.ceilings[i];
    const upper = ceiling === undefined ? cents : BigInt(ceiling * 100);
    units += ((cents < upper ? cents : upper) - lower) * BigInt(Math.round(rate * 100));
    if (cents <= upper) break;
    lower = upper;
  }
  return units;
}

export function baseTax(income: string, schedule: Schedule) {
  if (!income) return null;
  const [dollars, fraction = ""] = income.split(".");
  const cents = BigInt(dollars + fraction.padEnd(2, "0"));
  const scale = BigInt(10000);
  const federalUnits = bracketUnits(cents, schedule.federal);
  const federal = (federalUnits + scale / BigInt(2)) / scale;
  // Pre-2000 proxy uses the same pre-credit basis throughout the comparison.
  const ontario = typeof schedule.ontario === "number"
    ? (federalUnits * BigInt(Math.round(schedule.ontario * 100)) + scale * scale / BigInt(2)) / (scale * scale)
    : (bracketUnits(cents, schedule.ontario) + scale / BigInt(2)) / scale;
  return { federal: Number(federal) / 100, ontario: Number(ontario) / 100, total: Number(federal + ontario) / 100 };
}

export function taxForYear(sourceYear: number, income: string) {
  const schedule = schedules[sourceYear];
  return { sourceYear, schedule, tax: schedule ? baseTax(income, schedule) : null };
}

export function simulate(input: Retirement) {
  const settings = retirementSchema.parse(input);
  if (settings.comparison === "fixed" || !settings.startYear || !settings.years) return [];
  const count = Number(settings.years);
  const { first } = historyPeriod(settings);
  if (first === undefined) return [];
  return Array.from({ length: count }, (_, i) => {
    const sourceYear = first + i;
    const year = Number(settings.startYear) + i;
    const market = returns[sourceYear];
    return { year, market, portfolio: market ? mixReturns(...market) : null,
      ...taxForYear(sourceYear, settings.income) };
  });
}

export function summarize(rows: ReturnType<typeof simulate>) {
  if (!rows.length || rows.some(row => !row.portfolio)) return null;
  return mixes.map((_, index) => {
    const rates = rows.map(row => row.portfolio![index]);
    const growth = rates.reduce((value, rate) => value * (1 + rate / 100), 1);
    return { average: rates.reduce((a, b) => a + b, 0) / rates.length,
      annualized: (growth ** (1 / rates.length) - 1) * 100 };
  });
}
