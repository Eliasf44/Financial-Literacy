import test from "node:test";
import assert from "node:assert/strict";
import { accountTypes, createAccount, createPlan, planSchema, removeAccount } from "../lib/plan.ts";

test("a completely optional plan, including zero accounts, is valid", () => {
  const plan = createPlan();
  assert.equal(planSchema.safeParse(plan).success, true);
  assert.equal(plan.accounts.length, 12);
  plan.accounts = [];
  assert.equal(planSchema.safeParse(plan).success, true);
});
test("four accounts are allowed independently per partner and category; five are rejected", () => {
  for (const type of accountTypes) {
    const plan = createPlan();
    const owners = (["tfsa", "rrsp", "dpsp", "lira"].includes(type) ? ["partner1", "partner2"] : ["family"]) as ("partner1" | "partner2" | "family")[];
    plan.accounts = owners.flatMap(owner => Array.from({ length: 4 }, () => createAccount(type, owner)));
    assert.equal(planSchema.safeParse(plan).success, true, type);
    plan.accounts.push(createAccount(type, owners[0]));
    assert.equal(planSchema.safeParse(plan).success, false, type);
  }
});
test("blank, zero, decimal money and negative annual growth remain distinguishable", () => {
  const plan = createPlan();
  plan.accounts[0].values = { balance: "0", growthRate: "-2.5", totalContribution: "1000.01", contributionEnd: "" };
  const saved = planSchema.parse(JSON.parse(JSON.stringify(plan)));
  assert.deepEqual(saved.accounts[0].values, plan.accounts[0].values);
});
test("invalid amounts and inverted contribution/closure ranges are rejected", () => {
  for (const balance of ["abc", "-1", "1e309", "NaN", "1,000"]) {
    const plan = createPlan(); plan.accounts[0].values.balance = balance;
    assert.equal(planSchema.safeParse(plan).success, false, balance);
  }
  const plan = createPlan();
  plan.accounts[0].values.contributionEnd = "2025";
  assert.equal(planSchema.safeParse(plan).success, false);
  plan.accounts[0].values.contributionEnd = "2026";
  const resp = plan.accounts.find(item => item.type === "resp")!;
  resp.values = { purchaseYear: "2030", closureYear: "2029" };
  assert.equal(planSchema.safeParse(plan).success, false);
});
test("removing a property clears the loan link without deleting loan data", () => {
  const plan = createPlan();
  const home = plan.accounts.find(item => item.type === "home")!;
  const loan = plan.accounts.find(item => item.type === "loan")!;
  loan.values = { linkedProperty: home.id, balance: "200000.50" };
  const changed = removeAccount(plan, home.id);
  assert.equal(changed.accounts.find(item => item.id === loan.id)?.values.linkedProperty, "");
  assert.equal(changed.accounts.find(item => item.id === loan.id)?.values.balance, "200000.50");
  assert.equal(planSchema.safeParse(changed).success, true);
  assert.equal(plan.accounts.length, 12);
});
test("ownership, duplicate identifiers, unexpected fields and dangling links are rejected", () => {
  const base = createPlan();
  const wrongOwner = structuredClone(base); wrongOwner.accounts[0].owner = "family";
  const duplicate = structuredClone(base); duplicate.accounts[1].id = duplicate.accounts[0].id;
  const unknown = structuredClone(base); unknown.accounts[0].values.unexpected = "1";
  const missing = structuredClone(base); missing.accounts.find(item => item.type === "loan")!.values.linkedProperty = crypto.randomUUID();
  for (const plan of [wrongOwner, duplicate, unknown, missing]) assert.equal(planSchema.safeParse(plan).success, false);
});
test("multiple beneficiaries and partial one-time payments round-trip without calculated payoff", () => {
  const plan = createPlan();
  const resp = plan.accounts.find(item => item.type === "resp")!;
  resp.beneficiaries = [{ id: crypto.randomUUID(), name: "Example A" }, { id: crypto.randomUUID(), name: "" }];
  const loan = plan.accounts.find(item => item.type === "loan")!;
  loan.payments = [{ id: crypto.randomUUID(), amount: "", year: "2032", payoff: "Yes" }, { id: crypto.randomUUID(), amount: "0", year: "", payoff: "" }];
  assert.deepEqual(planSchema.parse(JSON.parse(JSON.stringify(plan))), plan);
});
