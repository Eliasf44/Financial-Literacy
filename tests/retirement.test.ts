import test from "node:test";
import assert from "node:assert/strict";
import { returns, schedules } from "../lib/annual-history.ts";
import { emptyRetirement, retirementSchema, simulate, summarize, mixReturns } from "../lib/retirement.ts";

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

test("future periods show gaps unless explicitly replayed, using same years for tax and markets", () => {
  const future = { ...example, startYear: "2026", income: "10000" };
  const rows = simulate(future);
  assert.equal(rows[0].tax?.federal, 1400);
  assert.equal(rows[1].tax, null);
  assert.equal(summarize(rows), null);
  const replay = simulate({ ...future, historyYear: "1991" });
  assert.equal(replay[34].year, 2060);
  assert.equal(replay[34].sourceYear, 2025);
  assert.equal(replay[34].tax?.federal, 1450);
  assert.deepEqual(summarize(replay), summarize(simulate(example)));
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
