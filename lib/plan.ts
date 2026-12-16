import { z } from "zod";
import { retirementSchema } from "./retirement.ts";

export const ACCOUNT_LIMIT = 4;
export const provinces = ["Alberta", "British Columbia", "Manitoba", "New Brunswick", "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia", "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"];
export const accountTypes = ["tfsa", "rrsp", "dpsp", "lira", "resp", "cash", "home", "loan"] as const;
export type AccountType = typeof accountTypes[number];
export type Owner = "partner1" | "partner2" | "family";
export type FieldDefinition = { key: string; label: string; kind?: "money" | "rate" | "year" | "age" | "date" | "select"; options?: string[]; help?: string; group?: string };
const balance: FieldDefinition = { key: "balance", label: "Balance", kind: "money" };
const growth: FieldDefinition = { key: "growthRate", label: "Growth rate (after fees)", kind: "rate" };
const conversion: FieldDefinition = { key: "conversionAge", label: "Conversion age", kind: "age" };
const contributionYears: FieldDefinition[] = [
  { key: "contributionStart", label: "Start year", kind: "year", group: "Contributions" },
  { key: "contributionEnd", label: "End year", kind: "year", group: "Contributions" },
];
export const definitions: Record<AccountType, { title: string; fullName: string; description: string; fields: FieldDefinition[] }> = {
  tfsa: { title: "TFSA", fullName: "Tax-Free Savings Account", description: "Keep each partner’s tax-free savings accounts together.", fields: [balance, growth, ...contributionYears, { key: "totalContribution", label: "Total contribution", kind: "money", group: "Contributions", help: "Total planned across the contribution years above." }] },
  rrsp: { title: "RRSP", fullName: "Registered Retirement Savings Plan", description: "Record your retirement savings and contribution plans.", fields: [balance, growth, conversion, ...contributionYears, { key: "annualContribution", label: "Annual contribution (present value)", kind: "money", group: "Contributions", help: "Enter the amount in today’s dollars." }] },
  dpsp: { title: "DPSP", fullName: "Deferred Profit Sharing Plan", description: "A place for savings contributed by your employer.", fields: [balance, conversion, ...contributionYears, { key: "employerContribution", label: "Annual employer contribution", kind: "money", group: "Contributions" }] },
  lira: { title: "LIRA", fullName: "Locked-in Retirement Account", description: "Record locked-in savings and the jurisdiction that applies.", fields: [balance, growth, { key: "jurisdiction", label: "Jurisdiction", kind: "select", options: [...provinces, "Federal", "Other / unsure"] }, conversion] },
  resp: { title: "Family RESP", fullName: "Registered Education Savings Plan", description: "Keep your family’s education savings and beneficiaries in one place.", fields: [balance, growth, { key: "purchaseYear", label: "Purchase / opening year", kind: "year" }, { key: "closureYear", label: "Account closure year", kind: "year" }, ...contributionYears, { key: "annualContribution", label: "Annual contribution", kind: "money", group: "Contributions" }] },
  cash: { title: "Cash sweep accounts", fullName: "Cash sweep account", description: "Add a person and the interest rate for their cash account.", fields: [{ key: "person", label: "Name" }, { key: "interestRate", label: "Interest rate", kind: "rate" }] },
  home: { title: "Family home", fullName: "Property", description: "Record your home’s value and any plans to sell.", fields: [{ key: "propertyType", label: "Property type", help: "For example, detached house or condominium." }, { key: "marketValue", label: "Market value", kind: "money" }, { key: "costBasis", label: "Adjusted cost basis", kind: "money" }, growth, { key: "sell", label: "Liquidate / sell?", kind: "select", options: ["Yes", "No", "Unsure"] }, { key: "saleYear", label: "Planned sale year", kind: "year" }] },
  loan: { title: "Liabilities & loans", fullName: "Mortgage or loan", description: "Keep track of balances, regular payments, and one-time payments.", fields: [{ key: "loanType", label: "Loan type", help: "For example, mortgage or personal loan." }, { key: "paymentType", label: "Payment type", help: "For example, principal and interest, or interest only." }, balance, { key: "interestRate", label: "Interest rate", kind: "rate" }, { key: "annualPayment", label: "Payment amount per year", kind: "money" }, { key: "linkedProperty", label: "Linked property", kind: "select" }] },
};
const text = z.string().max(300);
const personSchema = z.object({ name: text, birthYear: text, retirementAge: text, province: text }).strict();
const paymentSchema = z.object({ id: z.string().uuid(), payoff: z.enum(["", "Yes", "No", "Unsure"]), amount: text, year: text }).strict();
const accountSchema = z.object({ id: z.string().uuid(), type: z.enum(accountTypes), owner: z.enum(["partner1", "partner2", "family"]), name: text, values: z.record(text), beneficiaries: z.array(z.object({ id: z.string().uuid(), name: text }).strict()).max(30), payments: z.array(paymentSchema).max(100) }).strict();
export const planSchema = z.object({ schemaVersion: z.literal(1), retirement: retirementSchema.optional(), planningYear: text, balanceDate: text, people: z.object({ partner1: personSchema, partner2: personSchema }).strict(), accounts: z.array(accountSchema).max(48) }).strict().superRefine((plan, ctx) => {
  const ids = new Set<string>();
  const counts = new Map<string, number>();
  const issue = (message: string, path: (string | number)[]) => ctx.addIssue({ code: z.ZodIssueCode.custom, message, path });
  const uniqueId = (id: string, path: (string | number)[]) => { if (ids.has(id)) issue("Duplicate item identifier.", path); ids.add(id); };
  const number = (value: string, kind: string | undefined, path: (string | number)[]) => {
    if (!value || !kind || !["money", "rate", "year", "age"].includes(kind)) return;
    const valid = /^-?\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value));
    if (!valid) return issue("Enter a valid number or leave the field blank.", path);
    if (kind !== "rate" && Number(value) < 0) issue("Use zero or a positive number.", path);
    if (["year", "age"].includes(kind) && !Number.isInteger(Number(value))) issue("Use a whole number.", path);
  };
  number(plan.planningYear, "year", ["planningYear"]);
  if (plan.balanceDate && (!/^\d{4}-\d{2}-\d{2}$/.test(plan.balanceDate) || Number.isNaN(Date.parse(plan.balanceDate)))) issue("Choose a valid balance date.", ["balanceDate"]);
  for (const owner of ["partner1", "partner2"] as const) {
    number(plan.people[owner].birthYear, "year", ["people", owner, "birthYear"]);
    number(plan.people[owner].retirementAge, "age", ["people", owner, "retirementAge"]);
  }
  plan.accounts.forEach((account, i) => {
    uniqueId(account.id, ["accounts", i, "id"]);
    const personal = ["tfsa", "rrsp", "dpsp", "lira"].includes(account.type);
    if (personal === (account.owner === "family")) issue("Account ownership does not match its category.", ["accounts", i, "owner"]);
    const key = account.type + ":" + account.owner;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (counts.get(key)! > ACCOUNT_LIMIT) issue("A maximum of four accounts is allowed per category and owner.", ["accounts", i]);
    for (const [key, value] of Object.entries(account.values)) {
      const field = definitions[account.type].fields.find(field => field.key === key);
      if (!field) { issue("Unrecognized account field.", ["accounts", i, "values", key]); continue; }
      number(value, field.kind, ["accounts", i, "values", key]);
      if (value && field.options && !field.options.includes(value)) issue("Choose an available option.", ["accounts", i, "values", key]);
    }
    const { contributionStart: start, contributionEnd: end, purchaseYear, closureYear, linkedProperty } = account.values;
    if (start && end && Number(end) < Number(start)) issue("Contribution end year must follow the start year.", ["accounts", i, "values", "contributionEnd"]);
    if (purchaseYear && closureYear && Number(closureYear) < Number(purchaseYear)) issue("Closure year must follow the opening year.", ["accounts", i, "values", "closureYear"]);
    if (linkedProperty && !plan.accounts.some(item => item.id === linkedProperty && item.type === "home")) issue("The linked property is no longer available.", ["accounts", i, "values", "linkedProperty"]);
    if (account.type !== "resp" && account.beneficiaries.length) issue("Only RESPs have beneficiaries.", ["accounts", i, "beneficiaries"]);
    if (account.type !== "loan" && account.payments.length) issue("Only loans have one-time payments.", ["accounts", i, "payments"]);
    account.beneficiaries.forEach((item, b) => uniqueId(item.id, ["accounts", i, "beneficiaries", b, "id"]));
    account.payments.forEach((payment, p) => {
      uniqueId(payment.id, ["accounts", i, "payments", p, "id"]);
      number(payment.amount, "money", ["accounts", i, "payments", p, "amount"]);
      number(payment.year, "year", ["accounts", i, "payments", p, "year"]);
    });
  });
});
export type Plan = z.infer<typeof planSchema>;
export type Account = Plan["accounts"][number];
export type Payment = Account["payments"][number];
export function createAccount(type: AccountType, owner: Owner): Account {
  return { id: crypto.randomUUID(), type, owner, name: "", values: type === "tfsa" ? { contributionStart: "2026" } : {}, beneficiaries: type === "resp" ? [{ id: crypto.randomUUID(), name: "" }] : [], payments: [] };
}
export function createPlan(): Plan {
  const person = () => ({ name: "", birthYear: "", retirementAge: "", province: "" });
  return { schemaVersion: 1, planningYear: "", balanceDate: "", people: { partner1: person(), partner2: person() }, accounts: accountTypes.flatMap(type => ["tfsa", "rrsp", "dpsp", "lira"].includes(type) ? [createAccount(type, "partner1"), createAccount(type, "partner2")] : [createAccount(type, "family")]) };
}
export function removeAccount(plan: Plan, id: string): Plan {
  return { ...plan, accounts: plan.accounts.filter(account => account.id !== id).map(account => account.values.linkedProperty === id ? { ...account, values: { ...account.values, linkedProperty: "" } } : account) };
}
