"use client";

import { useState } from "react";
import { ChartNoAxesCombined, ChevronLeft, ChevronRight } from "lucide-react";
import { FixedResults, HistoricalResults } from "./retirement-results";
import { emptyRetirement, historyPeriod, LAST_TAX, MAX_YEARS, mixes, retirementSchema, simulate, summarize, taxForYear, type Retirement } from "../lib/retirement";
import type { Bands } from "../lib/annual-history";

const percent = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const rate = (n: number) => percent.format(n) + "%";
const range = (n: number) => "$" + n.toLocaleString("en-CA");
const span = (year: number, years: number) => years === 1 ? String(year) : year + "–" + (year + years - 1);
const duration = (years: number) => years === 1 ? "1 year" : years + " years";
type Rows = ReturnType<typeof simulate>;
const mixLabel = (n: number) => n + "/" + (100 - n);

function Brackets({ title, bands }: { title: string; bands: Bands | number }) {
  return <div><h4>{title}</h4>
    {typeof bands === "number" ? <p>{bands}% of basic federal tax. The comparison uses federal tax before credits as a proxy.</p>
      : <dl>{bands.rates.map((r, i) => {
        const min = bands.ceilings[i - 1], max = bands.ceilings[i];
        return <div key={i}><dt>{!min ? "Up to " + range(max) : !max ? "Over " + range(min) : "Over " + range(min) + " to " + range(max)}</dt><dd>{r}%</dd></div>;
      })}</dl>}
  </div>;
}

function rateRange(s: Bands | number) {
  return typeof s === "number" ? s + "% of federal" : s.rates[0] + "–" + s.rates[s.rates.length - 1] + "%";
}

function TaxHistory({ years }: { years: ReturnType<typeof taxForYear>[] }) {
  const hasIncome = years.some(row => row.tax);
  return <>
    <p className="sim-note">Open a year to see its brackets. Each rate applies only to income within that bracket.
      {hasIncome && " Estimates use the same taxable income each year, before credits, surtaxes, tax reductions and the Ontario Health Premium. Final tax payable will differ."}</p>
    {years.some(row => typeof row.schedule?.ontario === "number") &&
      <p className="sim-alert">Before 2000, Ontario applied a percentage to basic federal tax. For those years the estimate uses federal tax before credits as an approximation.</p>}
    <div className="tax-history">
      <div className="tax-grid tax-head" aria-hidden="true"><span>Tax year</span><span>Federal</span><span>Ontario</span>{hasIncome && <span>Combined</span>}</div>
      {years.map(({ sourceYear, schedule, tax }) => schedule
        ? <details key={sourceYear}>
            <summary><span className="tax-grid"><strong>{sourceYear}</strong>
              <span><b>Federal </b>{tax ? dollars.format(tax.federal) : rateRange(schedule.federal)}</span>
              <span><b>Ontario </b>{tax ? dollars.format(tax.ontario) : rateRange(schedule.ontario)}</span>
              {tax && <span><b>Combined </b>{dollars.format(tax.total)}</span>}
            </span></summary>
            <div className="tax-bands"><Brackets title={sourceYear + " federal brackets"} bands={schedule.federal} /><Brackets title={sourceYear + " Ontario rates"} bands={schedule.ontario} /></div>
          </details>
        : <p className="tax-missing" key={sourceYear}>{sourceYear} · Tax schedule unavailable</p>)}
    </div>
  </>;
}

function ReturnCell({ value }: { value: number }) {
  return <td className={value < 0 ? "negative" : undefined}>{rate(value)}</td>;
}

function ComparisonTable({ rows, index }: { rows: Rows; index: number }) {
  const stats = summarize(rows);
  if (!stats) return <p className="sim-alert">The full market history for this period is unavailable.</p>;
  return <table className="mix-table">
    <caption className="sr-only">Portfolio returns for {span(rows[0].sourceYear, rows.length)}</caption>
    <thead><tr>
      <th scope="col">Stocks / bonds</th>
      <th scope="col">{"Year " + (index + 1) + " return"}</th>
      <th scope="col">Compounded per year</th>
    </tr></thead>
    <tbody aria-live="polite">{stats.map((stat, i) =>
      <tr key={mixes[i]}>
        <th scope="row">{mixLabel(mixes[i])}</th>
        <ReturnCell value={rows[index].portfolio![i]} />
        <ReturnCell value={stat.annualized} />
      </tr>)}</tbody>
  </table>;
}

function YearExplorer({ rows }: { rows: Rows }) {
  const [index, setIndex] = useState(0);
  const selected = rows[index];
  const label = "Year " + (index + 1) + " of " + rows.length;
  return <>
    <div className="sim-year">
      <strong>{label} <span>·</span> {selected.year}</strong>
      <span>Using {selected.sourceYear} returns</span>
    </div>
    {rows.length > 1 && <div className="sim-slider">
      <button type="button" aria-label="Previous retirement year" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft size={21} /></button>
      <input type="range" min={1} max={rows.length} value={index + 1}
        aria-label="Year of retirement" aria-valuetext={label + ", " + selected.year + ", using " + selected.sourceYear + " returns"}
        onChange={event => setIndex(Number(event.target.value) - 1)} />
      <button type="button" aria-label="Next retirement year" disabled={index === rows.length - 1} onClick={() => setIndex(index + 1)}><ChevronRight size={21} /></button>
    </div>}
    <ComparisonTable rows={rows} index={index} />
  </>;
}

function AnnualReturns({ rows }: { rows: Rows }) {
  return <details className="sim-detail">
    <summary>View all annual returns</summary>
    <p className="sim-note">Each mix resets to its target weights at the start of every year.</p>
    <div className="returns-scroll" tabIndex={0} role="region" aria-label="Annual returns, scroll to see all portfolios">
      <table><caption className="sr-only">Calendar-year total returns and annually rebalanced portfolios</caption>
        <thead><tr><th scope="col">Plan year</th><th scope="col">History</th><th scope="col">TSX</th><th scope="col">Bonds</th>
          {mixes.map(m => <th key={m} scope="col">{mixLabel(m)}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.year}><th scope="row">{row.year}</th><td>{row.sourceYear}</td>
          {row.market && row.portfolio ? [...row.market, ...row.portfolio].map((value, i) => <ReturnCell key={i} value={value} />)
            : <td colSpan={5}>Annual returns unavailable</td>}</tr>)}</tbody>
      </table>
    </div>
  </details>;
}

export default function RetirementSection({ value, change }: {
  value?: Retirement; change: (next: Retirement) => void;
}) {
  // An untouched plan can explore an example without creating a saved entry.
  const [exampleMode, setExampleMode] = useState<"replay" | "fixed">("fixed");
  const example = { ...emptyRetirement, startYear: String(new Date().getFullYear() + 2), years: "30", comparison: exampleMode };
  const settings = value ?? example;
  const fixed = settings.comparison === "fixed";
  function chooseMode(comparison: "replay" | "fixed") {
    if (value) change({ ...value, comparison });
    else setExampleMode(comparison);
  }
  const [latestTax, setLatestTax] = useState(false);
  const parsed = retirementSchema.safeParse(settings);
  const error = (key: keyof Retirement) => parsed.error?.issues.find(item => item.path[0] === key)?.message;
  const yearError = error("startYear");
  // While a field is being edited, keep unrelated views available.
  const marketSettings: Retirement = {
    ...settings,
    income: error("income") ? "" : settings.income,
    fixedRate: error("fixedRate") ? "" : settings.fixedRate,
    startingSavings: error("startingSavings") ? "" : settings.startingSavings,
    annualWithdrawal: error("annualWithdrawal") ? "" : settings.annualWithdrawal,
  };
  const hasDates = !!settings.startYear && !!settings.years && !yearError && !error("years") && !error("historyYear");
  const period = historyPeriod(settings);
  const rows = !fixed && hasDates ? simulate(marketSettings) : [];
  const hasPeriod = rows.length > 0;
  const taxYears = latestTax || !hasPeriod ? [taxForYear(LAST_TAX, marketSettings.income)] : rows;

  function input(key: "startYear" | "income" | "fixedRate" | "startingSavings" | "annualWithdrawal", label: string, placeholder: string) {
    const issue = error(key);
    const id = "simulation-" + key;
    return <div className={"field" + (issue ? " field-error" : "")}>
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap"><input id={id} inputMode={key === "startYear" ? "numeric" : key === "fixedRate" ? "text" : "decimal"}
        placeholder={placeholder} value={settings[key] ?? ""} autoComplete="off" aria-invalid={!!issue}
        aria-describedby={issue ? id + "-error" : undefined}
        onChange={event => change({ ...settings, [key]: event.target.value })} /></div>
      {issue && <small className="error-text" id={id + "-error"}>{issue}</small>}
    </div>;
  }

  return <section id="retirement" className="plan-section simulation" aria-label="Retirement simulation">
    <div className="section-heading"><div><div className="section-kicker"><ChartNoAxesCombined size={18} /> RETIREMENT SIMULATION</div>
      <h2>Plan your retirement</h2><p>Try a fixed return or see how your savings would fare if past markets repeated.</p>
    </div></div>
    <div className="sim-panel">
      {!value && <div className="sim-example">
        <span>Example dates. Change them or enter your own assumptions.</span>
        <button type="button" className="text-button" onClick={() => change(example)}>Use these dates</button>
      </div>}
      <div className="sim-inputs">
        {input("startYear", "When will you retire?", "e.g. " + example.startYear)}
        <div className="field">
          <label htmlFor="simulation-years">How long should we plan for?</label>
          <div className="input-wrap"><select id="simulation-years" value={settings.years}
            onChange={event => change({ ...settings, years: event.target.value, historyYear: "" })}>
            <option value="">Choose 1–{MAX_YEARS} years</option>
            {Array.from({ length: MAX_YEARS }, (_, i) => <option key={i + 1} value={i + 1}>{duration(i + 1)}</option>)}
          </select></div>
        </div>
      </div>
      <div className="sim-modes" role="group" aria-label="How to compare returns">
        <button type="button" aria-pressed={fixed} onClick={() => chooseMode("fixed")}>Fixed return</button>
        <button type="button" aria-pressed={!fixed} onClick={() => chooseMode("replay")}>Year by year</button>
      </div>
      {(fixed || error("fixedRate")) && <div className="sim-rate">
        {input("fixedRate", "Annual return after fees (%)", "e.g. 4 or -3")}
        <p className="sim-note">Use one rate for the whole portfolio every year. You can try a gain, zero or a loss.</p>
      </div>}
      <div className="sim-inputs">
        {input("startingSavings", "Savings at retirement (CAD)", "Optional")}
        {input("annualWithdrawal", "Yearly withdrawal (CAD)", "Optional")}
      </div>
      <p className="sim-note">Enter both amounts to test how long savings last. The same amount comes out at the start of each year. Enter 0 for no withdrawals. Taxes and inflation are excluded.</p>
      {fixed && hasDates && <FixedResults settings={marketSettings} />}
      {hasPeriod && <>
        {period.unavailable && <div className="sim-alert" role="status">
          The saved history starting in {settings.historyYear} does not cover {duration(rows.length)}. Showing the automatic period.
          <button type="button" className="text-button" onClick={() => change({ ...settings, historyYear: "" })}>Use automatic selection</button>
        </div>}
        <div className="sim-periods" role="status">
          {settings.startYear && settings.years && <div>Your retirement<strong>{span(Number(settings.startYear), Number(settings.years))}</strong></div>}
          <div>Market history used<strong>{span(rows[0].sourceYear, rows.length)}</strong></div>
        </div>
        <YearExplorer rows={rows} key={rows.length} />
        <p className="sim-note">The last column shows the equivalent annual growth over {duration(rows.length)} before withdrawals. Historical index returns exclude fees. Future returns may differ.</p>
        <HistoricalResults settings={marketSettings} replay={historyYear => change({ ...settings, historyYear })} />
        <details className="sim-detail">
          <summary>Change the historical period</summary>
          <div className="field">
            <label htmlFor="simulation-historyYear">Canadian stock and bond returns</label>
            <div className="input-wrap"><select id="simulation-historyYear" value={settings.historyYear}
              onChange={event => change({ ...settings, historyYear: event.target.value })}>
              <option value="">Automatic · {span(period.automatic, rows.length)}</option>
              {period.unavailable && <option value={settings.historyYear} disabled>{settings.historyYear} · Unavailable</option>}
              {period.starts.map(start => <option key={start} value={start}>{span(start, rows.length)}</option>)}
            </select></div>
          </div>
          <p className="sim-note">Automatic uses your exact years when available, or the most recent complete period. Changing the number of years returns this setting to automatic.</p>
        </details>
        <AnnualReturns rows={rows} />
      </>}
      {!hasDates && !yearError && <p className="sim-note" role="status">Choose a retirement year and a length of up to {MAX_YEARS} years.</p>}
      <details className="sim-detail">
        <summary>Historical income tax</summary>
        <p className="sim-note">Compare federal and Ontario tax rules for one person. These are historical examples. Future tax rules may change.</p>
        <div className="sim-inputs">
          {input("income", "Annual taxable income (CAD)", "Optional · View brackets only")}
          {hasPeriod && <div className="field">
            <label htmlFor="simulation-tax-period">Tax years</label>
            <div className="input-wrap"><select id="simulation-tax-period" value={latestTax ? "latest" : "history"}
              onChange={event => setLatestTax(event.target.value === "latest")}>
              <option value="history">{span(rows[0].sourceYear, rows.length)} · Market history</option>
              <option value="latest">{LAST_TAX} · Latest available</option>
            </select></div>
          </div>}
        </div>
        <TaxHistory years={taxYears} />
      </details>
      <details className="sim-detail sim-sources"><summary>How it works and data sources</summary>
        <p>Fixed return applies your rate to the balance after each withdrawal. The calculation rounds to cents once a year. Starting savings and withdrawals are separate from your account entries and historical tax estimates.</p>
        <p>Year by year uses the S&amp;P/TSX Composite and FTSE Canada Universe Bond total returns in CAD, including reinvested income. A 60/40 mix uses 60% of the stock return plus 40% of the bond return. No fees, inflation, tax or withdrawals are deducted.</p>
        <p>The compounded figure is the annual rate that would produce the same cumulative growth. Replaying past years illustrates a scenario and does not predict future returns or tax law.</p>
        <p>Market history comes from <a href="https://nesbittburns.bmo.com/delegate/services/file/471680/content" target="_blank" rel="noreferrer">BMO, Figure 14</a> through 2021, then <a href="https://www.northgrowth.com/performance/returns/" target="_blank" rel="noreferrer">North Growth</a> and <a href="https://www.manulife.com/global/en/institutional/strategies/public-markets/fixed-income/canadian-core-plus-fixed-income" target="_blank" rel="noreferrer">Manulife</a>.</p>
        <p>Tax schedules use the <a href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/all-years.html" target="_blank" rel="noreferrer">CRA</a>, <a href="https://www.ontario.ca/laws/statute/90i02/v1" target="_blank" rel="noreferrer">Ontario’s Income Tax Act</a>, <a href="https://www.oecd.org/content/dam/oecd/en/topics/policy-issues/tax-policy/personal-income-tax-rates-explanatory-annex.pdf" target="_blank" rel="noreferrer">OECD</a> and <a href="https://cffp.recherche.usherbrooke.ca/wp-content/uploads/2018/10/r_2017-06_regard_sur_changements_impots.pdf" target="_blank" rel="noreferrer">Université de Sherbrooke</a>. Data checked December 16, 2026.</p>
      </details>
    </div>
  </section>;
}
