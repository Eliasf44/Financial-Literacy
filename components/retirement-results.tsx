"use client";

import { useState } from "react";
import { fixedProjection, historicalSavings, type Outcome } from "../lib/projection";
import { mixes, type Retirement } from "../lib/retirement";

const money = new Intl.NumberFormat("en-CA");
const percent = new Intl.NumberFormat("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mixName = (mix: number) => mix + "/" + (100 - mix);
const hundred = BigInt(100);
function cad(cents: bigint) {
  const absolute = cents < 0 ? -cents : cents;
  return (cents < 0 ? "−$" : "$") + money.format(absolute / hundred) + "." + String(absolute % hundred).padStart(2, "0");
}

function BalanceTable({ outcome }: { outcome: Outcome }) {
  return <div className="returns-scroll" role="region" tabIndex={0} aria-label="Annual savings balances in Canadian dollars">
    <table>
      <caption className="sr-only">Yearly withdrawals, growth, savings and unmet withdrawals in CAD</caption>
      <thead><tr>{["Year", "Start", "Withdrawn", "Gain or loss", "End", "Shortfall"].map(title =>
        <th key={title} scope="col">{title}</th>)}</tr></thead>
      <tbody>{outcome.years.map(row => <tr key={row.year}>
        <th scope="row">{row.year}</th>
        <td>{cad(row.before)}</td><td>{cad(row.drawn)}</td>
        <td className={row.growth < 0 ? "negative" : ""}>{cad(row.growth)}</td>
        <td>{cad(row.closing)}</td>
        <td className={row.shortfall > 0 ? "negative" : ""}>{cad(row.shortfall)}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function Summary({ result }: { result: Outcome }) {
  const gap = result.firstGap;
  return gap
    ? <span className="negative">Short by {cad(gap.shortfall)} in {gap.year}</span>
    : <span>{cad(result.balance)} left</span>;
}

export function FixedResults({ settings }: { settings: Retirement }) {
  const result = fixedProjection(settings);
  if (!result) return <p className="sim-note">Enter an annual rate to see how growth compounds over your retirement.</p>;
  const { rate, cumulative, outcome } = result;
  const gap = outcome?.firstGap;
  const start = Number(settings.startYear);
  const end = start + Number(settings.years) - 1;
  return <>
    <div className="sim-periods" role="status">
      <div>Your retirement<strong>{start === end ? start : start + "–" + end}</strong></div>
      <div>{outcome ? "Savings at the end of " + end : "Total return before withdrawals"}
        <strong>{outcome ? cad(outcome.balance) : percent.format(cumulative) + "%"}</strong>
      </div>
    </div>
    {outcome ? <>
      <p role="status" className={gap ? "sim-alert" : "sim-note"}>
        {gap ? <>The first shortfall is in <b>{gap.year}</b>. You would be <b>{cad(gap.shortfall)}</b> short of that year’s withdrawal.</>
          : <>Every planned withdrawal is covered through <b>{end}</b> at {percent.format(rate)}% per year.</>}
      </p>
      <details className="sim-detail">
        <summary>View savings year by year</summary>
        <BalanceTable outcome={outcome} />
      </details>
    </> : <p className="sim-note">At {percent.format(rate)}% each year, this is the change over the whole period. Enter both amounts to check withdrawals.</p>}
  </>;
}

export function HistoricalResults({ settings, replay }: { settings: Retirement; replay: (year: string) => void }) {
  const [index, setIndex] = useState(0);
  const report = historicalSavings(settings);
  if (!report) return null;
  const end = Number(settings.startYear) + Number(settings.years) - 1;
  return <>
    <h3 className="sim-question">Would your savings last?</h3>
    <p className="sim-note">Each result shows the first missed withdrawal or the money left at the end of {end}.</p>
    <table className="mix-table stress-results">
      <caption className="sr-only">Withdrawals under selected and most difficult historical periods</caption>
      <thead><tr><th scope="col">Stocks / bonds</th><th scope="col">Selected history</th><th scope="col">Worst period tested</th></tr></thead>
      <tbody>{report.results.map(({ mix, selected, worst, source }) => {
        const last = source + Number(settings.years) - 1;
        const period = source === last ? String(source) : source + "–" + last;
        return <tr key={mix}><th scope="row">{mixName(mix)}</th>
          <td><Summary result={selected} /></td>
          <td><Summary result={worst} />
            <button type="button" className="text-button" aria-label={"Replay " + period + " for all portfolios, worst for " + mixName(mix)}
              onClick={() => replay(String(source))}>Replay {period}</button>
          </td></tr>;
      })}</tbody>
    </table>
    <p className="sim-note">We checked {report.count} complete periods of this length. Worst means the first shortfall came earliest, with larger gaps breaking ties. If all withdrawals were covered, we show the lowest ending balance. Other outcomes are possible.</p>
    <details className="sim-detail">
      <summary>View savings year by year</summary>
      <div className="field">
        <label htmlFor="balance-mix">Stocks / bonds for the selected history</label>
        <div className="input-wrap"><select id="balance-mix" value={index} onChange={event => setIndex(Number(event.target.value))}>
          {mixes.map((mix, i) => <option key={mix} value={i}>{mixName(mix)}</option>)}
        </select></div>
      </div>
      <BalanceTable outcome={report.results[index].selected} />
    </details>
  </>;
}
