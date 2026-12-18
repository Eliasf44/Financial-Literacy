import test from "node:test";
import assert from "node:assert/strict";
import { fixedProjection, historicalSavings } from "../lib/projection.ts";
import { returns, schedules } from "../lib/annual-history.ts";
import { emptyRetirement, historyStarts, historyPeriod, retirementSchema, simulate, summarize, mixReturns, taxForYear } from "../lib/retirement.ts";

const example = { ...emptyRetirement, startYear: "1991", years: "35" };

test("optional settings, valid years, duration and cents", () => {
  assert.deepEqual(simulate(emptyRetirement), []);
  for (const bad of [{ years: "0" }, { years: "36" }, { years: "1.5" }, { startYear: "9999" },
    { historyYear: "44" }, { income: "-1" }, { income: "10.005" }]) {
    assert.equal(retirementSchema.safeParse({ ...example, ...bad }).success, false);
  }
});

test("all source years have ordered tax brackets and complete market pairs through 2025", () => {
  for (let year = 1988; year <= 2026; year++) {
    if (year <= 2025) assert.ok(returns[year]?.every(Number.isFinite));
    const schedule = schedules[year];
    assert.ok(schedule);
    assert.equal(typeof schedule.ontario === "number", year < 2000);
    for (const bands of [schedule.federal, schedule.ontario]) {
      if (typeof bands === "number") continue;
      assert.equal(bands.ceilings.length + 1, bands.rates.length);
      assert.ok(bands.ceilings.every((n, i) => n > (bands.ceilings[i-1] ?? 0)));
    }
  }
});

test("35 years inclusive, annually reset weights, means and compound growth", () => {
  const rows = simulate(example);
  assert.equal(rows.length, 35);
  assert.equal(rows[34].year, 2025);
  assert.deepEqual(rows[34].portfolio, [20.064, 22.968, 25.872]);
  assert.deepEqual(mixReturns(-33, 6.41), [-17.236, -21.177, -25.118]);
  const stats = summarize(rows.slice(0, 2))!;
  const a = 16.064, b = 3.078;
  assert.equal(stats[0].average, (a + b) / 2);
  assert.ok(Math.abs(stats[0].annualized - (Math.sqrt((1+a/100)*(1+b/100))-1)*100) < 1e-10);
});

test("future plans automatically replay the most recent complete period", () => {
  const future = { ...example, startYear: "2026", income: "10000" };
  const rows = simulate(future);
  assert.equal(rows[0].sourceYear, 1991);
  assert.equal(rows[34].sourceYear, 2025);
  assert.equal(rows[34].year, 2060);
  assert.ok(rows.every(row => row.portfolio && row.schedule));
  assert.equal(taxForYear(2026, "10000").tax?.federal, 1400);
  const replay = simulate({ ...future, historyYear: "1991" });
  assert.deepEqual(rows, replay);
  assert.equal(replay[34].tax?.federal, 1450);
  assert.deepEqual(summarize(replay), summarize(simulate(example)));
});

test("a 2028 retirement maps to 1996–2025, with an optional complete custom history", () => {
  const settings = { ...emptyRetirement, startYear: "2028", years: "30" };
  const rows = simulate(settings);
  assert.deepEqual(rows.map(r => [r.year, r.sourceYear]),
    Array.from({ length: 30 }, (_, i) => [2028 + i, 1996 + i]));
  assert.deepEqual(historyStarts(35), [1991, 1990, 1989, 1988]);
  assert.equal(historyStarts(1)[0], 2025);
  assert.equal(historyStarts(36).length, 0);
  assert.equal(simulate({ ...settings, historyYear: "1992" })[29].sourceYear, 2021);
  assert.equal(simulate({ ...settings, years: "1" })[0].sourceYear, 2025);
  const legacy = { ...settings, historyYear: "2023" };
  assert.ok(historyPeriod(legacy).unavailable);
  assert.deepEqual(simulate(legacy), rows);
  assert.equal(legacy.historyYear, "2023");
  assert.equal(summarize([{ ...rows[0], portfolio: null }]), null);
});

test("a saved historical period keeps its own years and explicit history stays independent", () => {
  const settings = { ...example, startYear: "1999", years: "2" };
  assert.deepEqual(simulate(settings).map(r => r.sourceYear), [1999, 2000]);
  assert.deepEqual(simulate({ ...settings, historyYear: "2015" }).map(r => r.sourceYear), [2015, 2016]);
  assert.deepEqual(simulate({ ...settings, years: "" }), []);
  assert.deepEqual(simulate({ ...settings, startYear: "" }), []);
});

const fixed = { ...emptyRetirement, startYear: "2030", years: "2", comparison: "fixed" as const,
  fixedRate: "5", startingSavings: "1,000.00", annualWithdrawal: "100" };

test("fixed return replaces legacy averages, without assuming a rate or overwriting history", () => {
  const legacy = retirementSchema.parse({ ...example, comparison: "average25", historyYear: "1989" });
  assert.equal(legacy.comparison, "fixed");
  assert.equal(legacy.historyYear, "1989");
  assert.equal(fixedProjection(legacy), null);
  assert.deepEqual(simulate(fixed), []);
  assert.equal(simulate({ ...legacy, comparison: "replay" })[0].sourceYear, 1989);
  assert.deepEqual(retirementSchema.parse(example), example);
  for (const bad of [{ comparison: "arbitrary" }, { fixedRate: "-100.01" }, { fixedRate: "1.333" },
    { fixedRate: "NaN" }, { annualWithdrawal: "-1" }, { startingSavings: "1,20" }]) {
    assert.equal(retirementSchema.safeParse({ ...fixed, ...bad }).success, false);
  }
});

test("fixed returns compound after each withdrawal, with cents rounded annually", () => {
  const result = fixedProjection(fixed)!;
  assert.ok(Math.abs(result.cumulative - 10.25) < 1e-10);
  assert.deepEqual(result.outcome?.years.map(y => [y.year, Number(y.closing)]), [[2030, 94500], [2031, 88725]]);
  assert.equal(result.outcome?.firstGap, undefined);
  assert.equal(fixedProjection({ ...fixed, startingSavings: "0.10", annualWithdrawal: "0", years: "1" })?.outcome?.balance, BigInt(11));
  assert.equal(fixedProjection({ ...fixed, fixedRate: "-10", annualWithdrawal: "0" })?.outcome?.balance, BigInt(81000));
});

test("zero is different from blank and the first unfunded year is reported without negative savings", () => {
  assert.equal(fixedProjection({ ...fixed, fixedRate: "" }), null);
  assert.equal(fixedProjection({ ...fixed, annualWithdrawal: "" })?.outcome, null);
  assert.equal(fixedProjection({ ...fixed, startingSavings: "" })?.outcome, null);
  assert.equal(fixedProjection({ ...fixed, fixedRate: "0", startingSavings: "200" })?.outcome?.firstGap, undefined);
  const result = fixedProjection({ ...fixed, fixedRate: "0", startingSavings: "135.45", years: "35" })!.outcome!;
  assert.equal(result.firstGap?.year, 2031);
  assert.equal(result.firstGap?.shortfall, BigInt(6455));
  assert.equal(result.balance, BigInt(0));
  assert.equal(result.years[34].drawn, BigInt(0));
  assert.equal(fixedProjection({ ...fixed, fixedRate: "-100" })?.outcome?.firstGap?.year, 2031);
  assert.equal(fixedProjection({ ...fixed, startingSavings: "0" })?.outcome?.firstGap?.year, 2030);
});

test("historical withdrawals check every contiguous period and flag a loss early in retirement", () => {
  const settings = { ...fixed, comparison: "replay" as const, historyYear: "2008",
    startingSavings: "215", annualWithdrawal: "100" };
  const report = historicalSavings(settings)!;
  assert.equal(report.count, 37);
  assert.equal(report.results[0].source, 2008);
  assert.equal(report.results[0].selected.firstGap?.year, 2031);
  assert.equal(report.results[0].selected.firstGap?.shortfall, BigInt(482));
  assert.equal(historicalSavings({ ...settings, years: "35" })?.count, 4);
  assert.equal(historicalSavings({ ...settings, annualWithdrawal: "" }), null);
  const one = historicalSavings({ ...settings, years: "1", annualWithdrawal: "0" })!;
  assert.equal(one.count, 38);
  assert.deepEqual(one.results.map(r => r.source), [2008, 2008, 2008]);
  assert.ok(one.results.every(r => r.worst.balance === r.selected.balance));
});

test("tax before credits distinguishes zero, missing income and progressive bands", () => {
  const scenario = { ...example, startYear: "2025", years: "1" };
  assert.equal(simulate(scenario)[0].tax, null);
  assert.deepEqual(simulate({ ...scenario, income: "0" })[0].tax, { federal: 0, ontario: 0, total: 0 });
  assert.deepEqual(simulate({ ...scenario, income: "60000" })[0].tax,
    { federal: 8857.5, ontario: 3321.67, total: 12179.17 });
  const transition = simulate({ ...scenario, startYear: "1999", years: "2", income: "10000" });
  assert.deepEqual(transition.map(r => r.tax?.ontario), [671.5, 637]);
});
