"use client";

import RetirementSection from "./retirement";
import { ChartNoAxesCombined } from "lucide-react";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookOpen, Check, CircleHelp, Download, Home, Landmark, Leaf, Plus, Save, Trash2, Users, Wallet, X } from "lucide-react";
import { ACCOUNT_LIMIT, accountTypes, createAccount, definitions, planSchema, provinces, removeAccount, type Account, type AccountType, type FieldDefinition, type Owner, type Plan } from "@/lib/plan";

type Errors = Record<string, string>;
type Removal = { title: string; detail: string; perform: () => void };
const fieldId = (path: string) => `field-${path.replaceAll(".", "-")}`;
const ownerLabel = (owner: Owner) => owner === "family" ? "Family" : owner === "partner1" ? "Partner 1" : "Partner 2";

function Field({ field, value, path, onChange, errors, options }: { field: FieldDefinition; value: string; path: string; onChange: (value: string) => void; errors: Errors; options?: { value: string; label: string }[] }) {
  const id = fieldId(path);
  const error = errors[path];
  const choices = options ?? field.options?.map(value => ({ label: value, value }));
  const numeric = ["money", "rate", "age", "year"].includes(field.kind ?? "");
  const hint = error || field.help;
  return <div className={`field ${error ? "field-error" : ""}`}>
    <label htmlFor={id}>{field.label}</label>
    <div className={`input-wrap ${field.kind === "money" ? "with-prefix" : ""} ${field.kind === "rate" ? "with-suffix" : ""}`}>
      {field.kind === "money" && <span className="input-prefix" aria-hidden="true">$</span>}
      {field.kind === "select" ? <select id={id} value={value} onChange={event => onChange(event.target.value)} aria-invalid={!!error} aria-describedby={hint ? `${id}-hint` : undefined}>
        <option value="">Not selected</option>
        {choices?.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select> : <input id={id} type={field.kind === "date" ? "date" : "text"} inputMode={numeric ? (field.kind === "year" || field.kind === "age" ? "numeric" : "decimal") : undefined} value={value} placeholder="Not entered" maxLength={300} onChange={event => onChange(event.target.value)} aria-invalid={!!error} aria-describedby={hint ? `${id}-hint` : undefined} autoComplete="off" />}
      {field.kind === "rate" && <span className="input-suffix" aria-hidden="true">%</span>}
    </div>
    {hint && <small id={`${id}-hint`} className={error ? "error-text" : "field-hint"}>{hint}</small>}
  </div>;
}

function AccountCard({ account, index, ordinal, plan, update, requestRemove, errors }: { account: Account; index: number; ordinal: number; plan: Plan; update: (account: Account) => void; requestRemove: (removal: Removal) => void; errors: Errors }) {
  const definition = definitions[account.type];
  const path = `accounts.${index}`;
  const fields = (group?: string) => definition.fields.filter(field => field.group === group).map(field => <Field key={field.key} field={field} value={account.values[field.key] ?? ""} path={`${path}.values.${field.key}`} errors={errors} onChange={value => update({ ...account, values: { ...account.values, [field.key]: value } })} options={field.key === "linkedProperty" ? plan.accounts.filter(item => item.type === "home").map((item, i) => ({ value: item.id, label: item.name || `Family home ${i + 1}` })) : undefined} />);
  return <article className={`account-card ${account.owner === "family" ? "family-card" : ""}`} aria-label={`${ownerLabel(account.owner)} ${definition.title} ${ordinal}`}>
    <div className="card-heading"><div className="card-title"><span className="account-symbol"><Wallet size={19} /></span><div><h4>{account.name || `${definition.title} ${ordinal}`}</h4><p>{definition.fullName}</p></div></div></div>
    <div className="card-fields">
      <Field field={{ key: "name", label: "Account nickname", help: "Optional — a name that helps you recognize this account." }} value={account.name} path={`${path}.name`} onChange={name => update({ ...account, name })} errors={errors} />
      {account.owner === "family" && account.type !== "loan" && <p className="ownership-note"><Users size={15} /> {plan.people.partner1.name || "Partner 1"} & {plan.people.partner2.name || "Partner 2"}</p>}
      <div className="field-grid">{fields()}</div>
      {definition.fields.some(field => field.group) && <div className="card-subsection"><h5>Contributions</h5><div className="field-grid">{fields("Contributions")}</div></div>}
      {account.type === "resp" && <div className="card-subsection"><div className="subsection-heading"><h5>Beneficiaries</h5><span className="muted">Optional</span></div>
        <div className="repeat-list">{account.beneficiaries.map((beneficiary, b) => <div className="repeat-row" key={beneficiary.id}>
          <Field field={{ key: "name", label: `Beneficiary ${b + 1} name` }} value={beneficiary.name} path={`${path}.beneficiaries.${b}.name`} onChange={name => update({ ...account, beneficiaries: account.beneficiaries.map(item => item.id === beneficiary.id ? { ...item, name } : item) })} errors={errors} />
          <button type="button" className="icon-button" aria-label={`Remove beneficiary ${b + 1}`} onClick={() => requestRemove({ title: "Remove beneficiary?", detail: "Their name will be removed from this RESP. You can undo this until your next edit.", perform: () => update({ ...account, beneficiaries: account.beneficiaries.filter(item => item.id !== beneficiary.id) }) })}><Trash2 size={18} /></button>
        </div>)}</div>
        <button type="button" className="text-button" disabled={account.beneficiaries.length >= 30} onClick={() => update({ ...account, beneficiaries: [...account.beneficiaries, { id: crypto.randomUUID(), name: "" }] })}><Plus size={16} /> Add beneficiary</button>
      </div>}
      {account.type === "loan" && <div className="card-subsection"><div className="subsection-heading"><h5>One-time payments</h5><span className="muted">Optional</span></div><p className="helper">Add extra payments or a planned payoff. Amounts are entered manually.</p>
        {account.payments.length === 0 && <p className="inline-empty">No one-time payments added.</p>}
        {account.payments.map((payment, p) => <div className="payment-row" key={payment.id}>
          <Field field={{ key: "year", label: "Year", kind: "year" }} value={payment.year} path={`${path}.payments.${p}.year`} onChange={year => update({ ...account, payments: account.payments.map(item => item.id === payment.id ? { ...item, year } : item) })} errors={errors} />
          <Field field={{ key: "amount", label: "Payment amount", kind: "money" }} value={payment.amount} path={`${path}.payments.${p}.amount`} onChange={amount => update({ ...account, payments: account.payments.map(item => item.id === payment.id ? { ...item, amount } : item) })} errors={errors} />
          <Field field={{ key: "payoff", label: "Full payoff?", kind: "select", options: ["Yes", "No", "Unsure"] }} value={payment.payoff} path={`${path}.payments.${p}.payoff`} onChange={payoff => update({ ...account, payments: account.payments.map(item => item.id === payment.id ? { ...item, payoff: payoff as typeof payment.payoff } : item) })} errors={errors} />
          <button type="button" className="icon-button" aria-label={`Remove one-time payment ${p + 1}`} onClick={() => requestRemove({ title: "Remove payment?", detail: "This one-time payment will be removed from the loan.", perform: () => update({ ...account, payments: account.payments.filter(item => item.id !== payment.id) }) })}><Trash2 size={18} /></button>
        </div>)}
        <button type="button" className="text-button" disabled={account.payments.length >= 100} onClick={() => update({ ...account, payments: [...account.payments, { id: crypto.randomUUID(), payoff: "", amount: "", year: "" }] })}><Plus size={16} /> Add one-time payment</button>
      </div>}
    </div>
  </article>;
}

export default function Planner() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [baseline, setBaseline] = useState("");
  const [revision, setRevision] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [active, setActive] = useState("household");
  const [removal, setRemoval] = useState<Removal | null>(null);
  const [undo, setUndo] = useState<Plan | null>(null);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = !!plan && JSON.stringify(plan) !== baseline;
  const hasPlan = plan !== null;

  async function load(signal?: AbortSignal) {
    try {
      const response = await fetch("/api/plan", { cache: "no-store", signal });
      const data = await response.json() as { plan: unknown; error?: string; revision: number; updatedAt: string | null };
      if (!response.ok) throw new Error(data.error);
      const parsed = planSchema.parse(data.plan);
      setPlan(parsed); setBaseline(JSON.stringify(parsed)); setRevision(data.revision); setUpdatedAt(data.updatedAt);
    } catch { if (!signal?.aborted) setError("Your saved information couldn’t be loaded. Please try again before making changes."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void load(controller.signal); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const leave = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  useEffect(() => {
    if (removal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [removal]);
  useEffect(() => {
    if (!hasPlan) return;
    const observer = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id); }, { rootMargin: "-100px 0px -65% 0px" });
    document.querySelectorAll("section[id]").forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [hasPlan]);

  function change(next: Plan) { setPlan(next); setErrors({}); setError(""); setUndo(null); setNotice(""); }
  function updateAccount(account: Account) { if (plan) change({ ...plan, accounts: plan.accounts.map(item => item.id === account.id ? account : item) }); }
  function requestRemove(item: Removal) { setRemoval(item); }
  function add(type: AccountType, owner: Owner) {
    if (!plan || plan.accounts.filter(item => item.type === type && item.owner === owner).length >= ACCOUNT_LIMIT) return;
    change({ ...plan, accounts: [...plan.accounts, createAccount(type, owner)] });
  }
  function deleteAccount(account: Account) {
    if (!plan) return;
    requestRemove({ title: `Remove ${account.name || definitions[account.type].title}?`, detail: account.type === "home" ? "This property will be removed and unlinked from any loans. The loans will be kept." : "This account and its entries will be removed from your plan. You can add a new account at any time.", perform: () => change(removeAccount(plan, account.id)) });
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!plan || saving) return;
    const parsed = planSchema.safeParse(plan);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map(issue => [issue.path.join("."), issue.message])));
      setError("A few entries need a quick check. Your changes have not been saved yet.");
      requestAnimationFrame(() => {
        const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        field?.closest("details")?.setAttribute("open", "");
        field?.focus();
      });
      return;
    }
    setSaving(true); setError(""); setErrors({});
    try {
      const response = await fetch("/api/plan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan: parsed.data, revision }) });
      const data = await response.json() as { error?: string; revision: number; updatedAt: string };
      if (!response.ok) throw new Error(data.error || "Your changes could not be saved.");
      setBaseline(JSON.stringify(plan)); setRevision(data.revision); setUpdatedAt(data.updatedAt); setUndo(null); setNotice("Your changes have been saved.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Unable to save. Please try again."); }
    finally { setSaving(false); }
  }
  function download() {
    if (!plan) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "financial-literacy-plan.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setUndo(null); setNotice("A copy of your current entries has been downloaded.");
  }
  const status = saving ? "Saving…" : dirty ? "Unsaved changes" : updatedAt ? "All changes saved" : "Ready when you are";
  const saveButton = <button className="button primary" type="submit" form="financial-plan" disabled={!plan || saving || !dirty}><Save size={17} />{saving ? "Saving…" : "Save changes"}</button>;
  const navLink = (id: string, label: string, Icon?: typeof Users) => <a key={id} href={`#${id}`} className={active === id ? "active" : ""} onClick={() => setActive(id)} aria-current={active === id ? "location" : undefined}>{Icon ? <Icon size={18} /> : <span className="nav-indent" />}{label}{plan && id in definitions && <span className="nav-count">{plan.accounts.filter(item => item.type === id).length}</span>}</a>;

  return <div className="app-shell">
    <a className="skip-link" href="#main">Skip to planning form</a>
    <aside className="sidebar">
      <a className="brand" href="#main"><span className="brand-mark" aria-hidden="true" /><span>Financial<br /><strong>Literacy</strong></span></a>
      <div className="workspace-label">YOUR FAMILY PLAN</div>
      <nav aria-label="Planning sections">
        {navLink("household", "Your household", Users)}
        {navLink("retirement", "Retirement simulation", ChartNoAxesCombined)}
        <p className="nav-group-label">SAVINGS & INVESTMENTS</p>
        {(["tfsa", "rrsp", "dpsp", "lira"] as const).map(type => navLink(type, definitions[type].title))}
        <p className="nav-group-label">FAMILY & PROPERTY</p>
        {navLink("resp", "Family RESP", BookOpen)}
        {navLink("cash", "Cash accounts", Wallet)}
        {navLink("home", "Family home", Home)}
        <p className="nav-group-label">LIABILITIES</p>
        {navLink("loan", "Mortgages & loans", Landmark)}
      </nav>
      <div className="sidebar-note"><Leaf size={22} /><p>A little clarity.<br /><strong>A more confident tomorrow.</strong></p></div>
      <div className="sidebar-footer">Made for your next chapter.</div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="breadcrumb">Your plan <span>/</span> <strong>Planning assumptions</strong></div><div className="topbar-actions"><span className={`save-status ${dirty ? "unsaved" : ""}`} role="status">{!dirty && updatedAt && <Check size={16} />}{status}</span>{saveButton}</div></header>
      <main id="main">
        <div className="page-intro"><div><p className="eyebrow">LET’S PUT YOUR PICTURE TOGETHER</p><h1>Planning Assumptions:<br /><span>Savings and Investments</span></h1><p className="intro-copy">Your accounts, your family, your plans. Start with what you know<br className="desktop-break" /> and come back to the rest whenever you’re ready.</p></div><div className="intro-emblem" aria-hidden="true"><Leaf size={49} strokeWidth={1.3} /><span /></div></div>
        <div className="guidance"><CircleHelp size={21} /><p><strong>Make this plan your own.</strong> Every field is optional. Keep the accounts you need, remove the ones you don’t, and add more at any time.</p><span className="currency-tag">All amounts in CAD</span></div>
        {error && <div className="error-banner" role="alert"><strong>{error}</strong>{!plan && <button type="button" className="button secondary" onClick={() => { setLoading(true); setError(""); void load(); }}>Try again</button>}</div>}
        {loading && <div className="loading-state" role="status"><Leaf size={30} /><p>Opening your plan…</p></div>}
        {!loading && plan && <form id="financial-plan" onSubmit={save} noValidate><fieldset className="form-body" disabled={saving}>
          <section id="household" className="plan-section"><div className="section-heading"><div><div className="section-kicker"><Users size={17} /> THE STARTING POINT</div><h2>Your household</h2><p>A few details to make this plan feel like yours.</p></div><span className="optional-badge">All optional</span></div>
            <div className="household-card"><div className="household-people">{(["partner1", "partner2"] as const).map(owner => <div key={owner} className="person-fields" role="group" aria-label={`${ownerLabel(owner)} details`}><h3><span className={`avatar ${owner === "partner2" ? "blue" : ""}`}>{owner === "partner1" ? "P1" : "P2"}</span>{ownerLabel(owner)}<span className="muted">Optional</span></h3><div className="field-grid">
              {([{ key: "name", label: "Name" }, { key: "birthYear", label: "Birth year", kind: "year" }, { key: "retirementAge", label: "Retirement age", kind: "age" }, { key: "province", label: "Province / territory", kind: "select", options: provinces }] as FieldDefinition[]).map(field => <Field key={field.key} field={field} value={plan.people[owner][field.key as keyof Plan["people"]["partner1"]]} path={`people.${owner}.${field.key}`} onChange={value => change({ ...plan, people: { ...plan.people, [owner]: { ...plan.people[owner], [field.key]: value } } })} errors={errors} />)}
            </div></div>)}</div><div className="planning-dates"><div><h4>A point in time</h4><p>Use a common date for your account balances.</p></div><Field field={{ key: "planningYear", label: "Planning start year", kind: "year" }} value={plan.planningYear} path="planningYear" onChange={planningYear => change({ ...plan, planningYear })} errors={errors} /><Field field={{ key: "balanceDate", label: "Balances as of", kind: "date" }} value={plan.balanceDate} path="balanceDate" onChange={balanceDate => change({ ...plan, balanceDate })} errors={errors} /></div></div>
          </section>
          <RetirementSection value={plan.retirement} change={retirement => change({ ...plan, retirement })} />
          {accountTypes.map(type => {
            const personal = ["tfsa", "rrsp", "dpsp", "lira"].includes(type);
            const owners: Owner[] = personal ? ["partner1", "partner2"] : ["family"];
            return <section id={type} key={type} className="plan-section"><div className="section-heading"><div><div className="section-kicker">{personal ? "SAVINGS & INVESTMENTS" : type === "loan" ? "LIABILITIES" : "FAMILY & PROPERTY"}</div><h2>{definitions[type].title}</h2><p>{definitions[type].description}</p></div><span className="limit-badge">Up to 4 {personal ? "per partner" : "accounts"}</span></div>
              <div className={personal ? "partner-columns" : "family-accounts"}>{owners.map(owner => {
                const accounts = plan.accounts.filter(item => item.type === type && item.owner === owner);
                return <div key={owner} className="owner-column" role="group" aria-label={`${ownerLabel(owner)} ${definitions[type].title} accounts`}>
                  {personal && <div className="owner-heading"><h3><span className={`avatar small ${owner === "partner2" ? "blue" : ""}`}>{owner === "partner1" ? "P1" : "P2"}</span>{plan.people[owner as "partner1" | "partner2"].name || ownerLabel(owner)}</h3><span>{accounts.length} of 4 accounts</span></div>}
                  {type === "cash" ? <div className="cash-card"><table><caption className="sr-only">Cash sweep accounts</caption><thead><tr><th scope="col">Person</th><th scope="col">Annual interest rate</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead><tbody>{accounts.map((account, i) => <tr key={account.id}><td><Field field={{ key: "person", label: `Person ${i + 1} name` }} value={account.values.person ?? ""} path={`accounts.${plan.accounts.indexOf(account)}.values.person`} onChange={person => updateAccount({ ...account, values: { ...account.values, person } })} errors={errors} /></td><td><Field field={{ key: "interestRate", label: `Person ${i + 1} interest rate`, kind: "rate" }} value={account.values.interestRate ?? ""} path={`accounts.${plan.accounts.indexOf(account)}.values.interestRate`} onChange={interestRate => updateAccount({ ...account, values: { ...account.values, interestRate } })} errors={errors} /></td><td><button type="button" className="icon-button" aria-label={`Remove cash account ${i + 1}`} onClick={() => deleteAccount(account)}><Trash2 size={18} /></button></td></tr>)}</tbody></table></div> : accounts.map((account, i) => <div key={account.id} className="account-wrapper"><AccountCard account={account} index={plan.accounts.indexOf(account)} ordinal={i + 1} plan={plan} update={updateAccount} requestRemove={requestRemove} errors={errors} /><div className="card-footer"><span>{ownerLabel(owner)} · {type.toUpperCase()}</span><button className="remove-button" type="button" aria-label={`Remove ${ownerLabel(owner)} ${definitions[type].title} ${i + 1}`} onClick={() => deleteAccount(account)}><Trash2 size={15} /> Remove</button></div></div>)}
                  {accounts.length === 0 && <div className="empty-state"><Wallet size={25} /><p>No {definitions[type].title.toLowerCase()} accounts added.</p><span>You can leave this section empty.</span></div>}
                  <button type="button" className="add-account" disabled={accounts.length >= ACCOUNT_LIMIT} onClick={() => add(type, owner)}><Plus size={18} />{accounts.length >= ACCOUNT_LIMIT ? "Maximum of 4 accounts reached" : `Add ${type === "cash" ? "cash account" : type === "loan" ? "loan" : type === "home" ? "home" : definitions[type].title}`}<span className="sr-only"> for {ownerLabel(owner)}</span></button>
                </div>;
              })}</div>
            </section>;
          })}
          <div className="finish-card"><span className="finish-icon"><Check size={25} /></span><div><h2>One step closer to a clearer picture.</h2><p>You don’t need every answer today. Save your progress and come back anytime.</p></div>{saveButton}</div>
        </fieldset></form>}
        <footer className="page-footer"><p>Financial Literacy <span>·</span> A little planning goes a long way.</p><button type="button" className="text-button" onClick={download} disabled={!plan || saving}><Download size={17} /> Download a copy</button></footer>
      </main>
    </div>
    {notice && <div className="toast" role="status"><Check size={18} /><span>{notice}</span>{undo && <button type="button" onClick={() => { change(undo); setUndo(null); setNotice("Removal undone."); }}>Undo</button>}<button type="button" className="icon-button" aria-label="Dismiss message" onClick={() => setNotice("")}><X size={16} /></button></div>}
    <dialog ref={dialog} onCancel={() => setRemoval(null)} aria-labelledby="remove-title"><div className="dialog-content"><span className="dialog-icon"><Trash2 size={23} /></span><h2 id="remove-title">{removal?.title}</h2><p>{removal?.detail}</p><div className="dialog-actions"><button type="button" className="button secondary" autoFocus onClick={() => setRemoval(null)}>Keep it</button><button type="button" className="button danger" onClick={() => { if (plan && removal) { removal.perform(); setUndo(structuredClone(plan)); setNotice("Removed from your plan. Undo is available until your next edit."); } setRemoval(null); }}>Remove</button></div></div></dialog>
  </div>;
}
