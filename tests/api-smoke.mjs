import assert from "node:assert/strict";

// Run only on the local development instance. Preserve the original document,
// and use revision leases so another tab's edits are never overwritten.
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:5173";
assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const get = async () => { const r = await fetch(`${base}/api/plan`); assert.equal(r.status, 200); return r.json(); };
async function put(plan, revision, extra = {}) {
  const options = { method: "PUT", headers: { "Content-Type": "application/json", ...extra }, body: JSON.stringify({ plan, revision }) };
  // The local Wrangler proxy can drop connections after header-only rejections.
  // Only retry that specific proxy response, always with the same revision.
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(`${base}/api/plan`, options);
    if (attempt >= 2 || response.status !== 503 ||
        !(await response.clone().text()).includes("Your worker restarted mid-request")) return response;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
}
const original = await get();
let revision = original.revision;
let changed = false;
try {
  const plan = structuredClone(original.plan);
  plan.people.partner1.name = "Temporary API test";
  plan.retirement = { startYear: "2028", years: "30", historyYear: "1996", income: "0", comparison: "fixed",
    fixedRate: "-2.50", startingSavings: "500,000", annualWithdrawal: "20000" };
  let response = await put(plan, revision);
  assert.equal(response.status, 200);
  changed = true; revision = (await response.json()).revision;
  assert.deepEqual((await get()).plan, plan);
  console.log("PASS: edit, save, and read persisted entries");
  response = await put({ ...plan, retirement: { ...plan.retirement, comparison: "unsupported" } }, revision);
  assert.equal(response.status, 400);
  assert.equal((await get()).revision, revision);
  console.log("PASS: invalid retirement comparison rejected");
  response = await put({ ...plan, retirement: { ...plan.retirement, fixedRate: "-100.01" } }, revision);
  assert.equal(response.status, 400);
  assert.equal((await get()).revision, revision);
  console.log("PASS: invalid annual rate rejected");
  response = await put({ ...plan, retirement: { ...plan.retirement, years: "36" } }, revision);
  assert.equal(response.status, 400);
  assert.equal((await get()).revision, revision);
  console.log("PASS: simulation limit enforced without changing the plan");
  response = await put(plan, original.revision);
  assert.equal(response.status, 409);
  console.log("PASS: stale saves rejected");
  response = await put(plan, revision, { Origin: "https://unrelated.example" });
  assert.equal(response.status, 403);
  console.log("PASS: cross-origin writes rejected");
  const invalid = structuredClone(plan);
  invalid.accounts = Array.from({ length: 5 }, () => ({ id: crypto.randomUUID(), type: "tfsa", owner: "partner1", name: "", values: {}, beneficiaries: [], payments: [] }));
  response = await put(invalid, revision);
  assert.equal(response.status, 400);
  assert.equal((await get()).revision, revision);
  console.log("PASS: server account limit enforced without changing saved data");
  response = await fetch(`${base}/api/plan`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: "{" });
  assert.equal(response.status, 400);
  response = await fetch(`${base}/api/plan`, { method: "PUT", headers: { "Content-Type": "text/plain" }, body: "test" });
  assert.equal(response.status, 415);
  console.log("PASS: malformed input rejected");
} finally {
  if (changed) {
    const restored = await put(original.plan, revision);
    assert.equal(restored.status, 200, "Test could not restore the plan at its expected revision. Check the local instance.");
    assert.deepEqual((await get()).plan, original.plan);
    console.log("PASS: original document restored");
  }
}
