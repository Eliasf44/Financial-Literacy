"use client";

import { useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { emptyRetirement, FIRST_YEAR, LAST_MARKET, LAST_TAX, MAX_YEARS, mixes, retirementSchema, simulate, summarize, type Retirement } from "../lib/retirement";
import type { Bands } from "../lib/annual-history";

const percent = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const rate = (n: number) => percent.format(n) + "%";
const range = (n: number) => "$" + n.toLocaleString("en-CA");
const labels = { startYear: "Retirement start year", years: "Years in retirement", income: "Annual taxable income (CAD)", historyYear: "Replay history from" };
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

function TaxHistory({ rows, replay }: { rows: ReturnType<typeof simulate>; replay: boolean }) {
  const hasIncome = rows.some(row => row.tax);
  return <>
    <p className="sim-note">Open a year to see the brackets. Each rate applies only to the portion in that bracket.
      {hasIncome ? " Estimates use the same taxable income for one person each year, before credits, surtaxes, tax reductions and the Ontario Health Premium. Final tax payable will differ." : " Enter one person’s annual taxable income above to compare amounts before credits and surtaxes."}</p>
    {rows.some(row => typeof row.schedule?.ontario === "number") &&
      <p className="sim-alert">Before 2000, Ontario applied a percentage to basic federal tax. For those years the estimate uses federal tax before credits as an approximation.</p>}
    <div className="tax-history">
      <div className="tax-grid tax-head" aria-hidden="true"><span>{replay ? "Plan / source" : "Year"}</span><span>Federal</span><span>Ontario</span>{hasIncome && <span>Combined</span>}</div>
      {rows.map(({ year, sourceYear, schedule, tax }) => schedule
        ? <details key={sourceYear}>
            <summary><span className="tax-grid"><strong>{year}{replay && <small> / {sourceYear}</small>}</strong>
              <span><b>Federal </b>{tax ? dollars.format(tax.federal) : rateRange(schedule.federal)}</span>
              <span><b>Ontario </b>{tax ? dollars.format(tax.ontario) : rateRange(schedule.ontario)}</span>
              {tax && <span><b>Combined </b>{dollars.format(tax.total)}</span>}
            </span></summary>
            <div className="tax-bands"><Brackets title={sourceYear + " federal brackets"} bands={schedule.federal} /><Brackets title={sourceYear + " Ontario rates"} bands={schedule.ontario} /></div>
          </details>
        : <p className="tax-missing" key={year}>{year}{replay && " / " + sourceYear} · Tax schedule unavailable</p>)}
    </div>
  </>;
}

function MarketHistory({ rows, replay }: { rows: ReturnType<typeof simulate>; replay: boolean }) {
  const stats = summarize(rows);
  return <>
    <p className="sim-note">The first number is the share in Canadian stocks. The rest is in Canadian bonds. Each mix resets to its target weights at the start of every year.</p>
    {stats && <div className="mix-cards">{stats.map((stat, i) => <div key={i}>
      <h4>{mixLabel(mixes[i])} <span>stocks / bonds</span></h4>
      <strong className={stat.average < 0 ? "negative" : ""}>{rate(stat.average)}</strong>
      <span>Average per year</span><p>Compounded <b>{rate(stat.annualized)}</b> per year</p>
    </div>)}</div>}
    <div className="returns-scroll" tabIndex={0} role="region" aria-label="Annual returns, scroll to see all portfolios">
      <table><caption className="sr-only">Calendar-year total returns and annually rebalanced portfolios</caption>
        <thead><tr><th scope="col">Year</th>{replay && <th scope="col">Source</th>}<th scope="col">TSX</th><th scope="col">Bonds</th>
          {mixes.map(m => <th key={m} scope="col">{mixLabel(m)}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.year}><th scope="row">{row.year}</th>{replay && <td>{row.sourceYear}</td>}
          {row.market && row.portfolio ? [...row.market, ...row.portfolio].map((n, i) =>
            <td key={i} className={n < 0 ? "negative" : ""}>{rate(n)}</td>)
            : <td colSpan={5} className="market-missing">Annual returns unavailable</td>}</tr>)}</tbody>
      </table>
    </div>
  </>;
}

export default function RetirementSection({ value = emptyRetirement, change }: {
  value?: Retirement; change: (next: Retirement) => void;
}) {
  const [taxView, setTaxView] = useState(false);
  const parsed = retirementSchema.safeParse(value);
  const rows = parsed.success ? simulate(parsed.data) : [];
  const replay = !!value.historyYear && value.historyYear !== value.startYear;
  const missing = rows.some(row => !row.market);
  const example = LAST_MARKET - MAX_YEARS + 1;
  function input(key: keyof Retirement, placeholder: string) {
    const issue = parsed.error?.issues.find(item => item.path[0] === key);
    const id = "simulation-" + key;
    return <div className={"field" + (issue ? " field-error" : "")}>
      <label htmlFor={id}>{labels[key]}</label>
      <div className="input-wrap"><input id={id} inputMode={key === "income" ? "decimal" : "numeric"}
        placeholder={placeholder} value={value[key]} autoComplete="off" aria-invalid={!!issue}
        aria-describedby={issue ? id + "-error" : undefined}
        onChange={event => change({ ...value, [key]: event.target.value })} /></div>
      {issue && <small className="error-text" id={id + "-error"}>{issue.message}</small>}
    </div>;
  }
  return <section id="retirement" className="plan-section simulation">
    <div className="section-heading"><div><div className="section-kicker"><ChartNoAxesCombined size={18} /> HISTORICAL COMPARISON</div>
      <h2>Retirement simulation</h2><p>Compare up to 35 years of investment returns and income tax in Ontario.</p>
    </div></div>
    <div className="sim-panel">
      <div className="sim-inputs">{input("startYear", "e.g. 1991")}{input("years", "1 to 35")}{input("income", "Optional, one person")}{input("historyYear", "Same as start year")}</div>
      <p className="sim-note">Returns cover {FIRST_YEAR}–{LAST_MARKET}. Tax schedules cover {FIRST_YEAR}–{LAST_TAX}. To simulate another period, enter a historical replay year. Both returns and tax rules will follow that history.</p>
      <div className="sim-actions">
        {!rows.length && <button type="button" className="button secondary" onClick={() => change({ ...value, startYear: String(example), years: String(MAX_YEARS), historyYear: "" })}>Try {example}–{LAST_MARKET}</button>}
        {rows.length > 0 && <strong role="status">{rows[0].year}–{rows[rows.length - 1].year}{replay && " using " + rows[0].sourceYear + "–" + rows[rows.length - 1].sourceYear + " history"}</strong>}
        {value.historyYear && <button type="button" className="text-button" onClick={() => change({ ...value, historyYear: "" })}>Use actual years</button>}
      </div>
      {rows.length > 0 && <>
        {missing && <div className="sim-alert">Some market years are unavailable. Averages require a full period.
          <button type="button" className="text-button" onClick={() => change({ ...value, historyYear: String(LAST_MARKET - rows.length + 1) })}>Replay {LAST_MARKET - rows.length + 1}–{LAST_MARKET}</button>
        </div>}
        <div className="sim-switch" role="group" aria-label="Comparison view">
          <button type="button" aria-pressed={!taxView} onClick={() => setTaxView(false)}>Portfolio returns</button>
          <button type="button" aria-pressed={taxView} onClick={() => setTaxView(true)}>Income tax</button>
        </div>
        {taxView ? <TaxHistory rows={rows} replay={replay} /> : <MarketHistory rows={rows} replay={replay} />}
      </>}
      <details className="sim-sources"><summary>How it works and data sources</summary>
        <p>Each year uses the S&amp;P/TSX Composite and FTSE Canada Universe Bond total returns in CAD, including reinvested income. A 60/40 mix uses 60% of the stock return plus 40% of the bond return. No fees, inflation, tax or withdrawals are deducted.</p>
        <p>The average is the arithmetic mean. The compounded figure is the annual rate that would produce the same cumulative growth. Replaying past years illustrates a scenario and does not predict future returns or tax law.</p>
        <p>Market history comes from <a href="https://nesbittburns.bmo.com/delegate/services/file/471680/content" target="_blank" rel="noreferrer">BMO, Figure 14</a> through 2021, then <a href="https://www.northgrowth.com/performance/returns/" target="_blank" rel="noreferrer">North Growth</a> and <a href="https://www.manulife.com/global/en/institutional/strategies/public-markets/fixed-income/canadian-core-plus-fixed-income" target="_blank" rel="noreferrer">Manulife</a>.</p>
        <p>Tax schedules use the <a href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/all-years.html" target="_blank" rel="noreferrer">CRA</a>, <a href="https://www.ontario.ca/laws/statute/90i02/v1" target="_blank" rel="noreferrer">Ontario’s Income Tax Act</a>, <a href="https://www.oecd.org/content/dam/oecd/en/topics/policy-issues/tax-policy/personal-income-tax-rates-explanatory-annex.pdf" target="_blank" rel="noreferrer">OECD</a> and <a href="https://cffp.recherche.usherbrooke.ca/wp-content/uploads/2018/10/r_2017-06_regard_sur_changements_impots.pdf" target="_blank" rel="noreferrer">Université de Sherbrooke</a>. Data checked December 16, 2026.</p>
      </details>
    </div>
  </section>;
}
