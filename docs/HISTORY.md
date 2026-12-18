# Retirement comparison

Checked December 16, 2026. The app bundles annual observations in `lib/annual-history.ts`. No household information is sent to data providers.

## How to use it

Choose a retirement year and 1–35 years. With no saved settings, the form shows example dates starting two years from now for 30 years. Choose **Use these dates** or edit the inputs, then **Save changes** to keep a scenario.

**Fixed return** starts with an empty annual percentage. Enter one portfolio rate after fees. For example, 4 means 4% per year. A rate alone shows cumulative change without withdrawals. Zero and losses down to −100% are allowed. The rate repeats every year, so this scenario cannot capture the order of market shocks.

**Year by year** uses the latest complete period of the same length when the retirement dates extend beyond available history. For example, a 2028–2057 plan uses 1996–2025. Move the slider or use the previous and next buttons to see which year supplies each return. A period entirely inside the dataset uses those actual years by default. **Change the historical period** offers all complete alternatives. Changing the duration resets that selection to automatic.

## Savings and difficult markets

Enter the investable balance at retirement and the annual amount needed from it, in CAD. These entries are independent of all other accounts. Leave either blank to skip the savings test. Enter zero for no withdrawals. At the start of each year the model pays as much of the requested withdrawal as the balance permits. The remaining money earns that year's return, with the closing balance rounded to cents. The first partially or entirely unpaid withdrawal is a shortfall. Ending at exactly zero after a fully funded final withdrawal counts as covered. The model makes no further contributions, tax deductions or inflation adjustments.

In **Year by year**, each portfolio is tested against every complete consecutive period of the requested length in 1988–2025. A 35-year plan has just four such periods. The worst result for each mix is the earliest missed payment, then the largest gap on that payment. If none fail, it is the lowest closing balance. Exact ties use the most recent period. The replay link applies that period to all mixes. Overlapping periods are historical examples and cannot establish the probability of success or a bound on future losses.

The first portfolio number is the Canadian stock percentage, with the rest in Canadian bonds. Each year starts at target weights. The annual return equals the weighted sum of both index returns. The compounded annual rate uses the geometric mean of annual growth factors. These are nominal CAD benchmarks with reinvested income before fees, withdrawals and taxes. Historical comparisons do not forecast future performance.

## Market data

- 1988–2021 come from [BMO Nesbitt Burns, Appendix A, Figure 14](https://nesbittburns.bmo.com/delegate/services/file/471680/content#page=10).
- 2022–2025 use the S&P/TSX Composite total return from [North Growth](https://www.northgrowth.com/performance/returns/) and the FTSE Canada Universe Bond Index benchmark from [Manulife](https://www.manulife.com/global/en/institutional/strategies/public-markets/fixed-income/canadian-core-plus-fixed-income). Use benchmark columns, excluding fund results. [RBC GAM](https://www.rbcgam.com/documents/en/the-big-picture/big-picture-capital-markets-data.pdf#page=10) provides a rounded comparison.

## Income tax

The tax view labels the actual tax year. Fixed return shows the latest available schedule. Year by year also offers the historical sample. No historical tax is deducted from either scenario.

Open any year for its marginal rates. An optional annual taxable income represents one Ontario resident with the same nominal amount in every source year. Apply rates only to the income inside each bracket. Round each jurisdiction once to cents and add the rounded amounts. Estimates omit credits including basic personal amounts, surtaxes, reductions, alternative minimum tax, and the Ontario Health Premium. They are unsuitable for filing or estimating final tax payable. Account balances do not determine taxable income.

- Federal schedules through 2014 use the [Université de Sherbrooke CFFP annex](https://cffp.recherche.usherbrooke.ca/wp-content/uploads/2018/10/r_2017-06_regard_sur_changements_impots.pdf#page=17), with top thresholds of $113,804 for [2004](https://www.canada.ca/en/news/archive/2004/12/canadians-benefit-again-2005-indexation-tax-system.html) and $128,800 for [2011](https://www.canada.ca/en/news/archive/2011/11/2012-indexation-adjustment-personal-income-tax-benefit-amounts.html) per federal announcements.
- Ontario used a percentage of basic federal tax through 1999 under [Income Tax Act section 4(5)](https://www.ontario.ca/laws/statute/90i02/v1). This comparison uses pre-credit federal tax as an approximation. For 2000–2014 see the [Ontario 2000 budget](https://www.archives.gov.on.ca/en/historical_documents_project/97-01/ONTARIO_2000_BUDGET.pdf#page=77) and [OECD provincial tables](https://www.oecd.org/content/dam/oecd/en/topics/policy-issues/tax-policy/personal-income-tax-rates-explanatory-annex.pdf#page=25).
- Both jurisdictions from 2015 use [CRA prior years](https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/all-years.html), [2025](https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/last-year.html) and [2026](https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html). For Ontario in 2015 use $81,847 per [CRA T4127](https://www.canada.ca/content/dam/cra-arc/migration/cra-arc/tx/bsnss/tpcs/pyrll/t4127/2015/t4127-15e.pdf#page=25) and [Ontario accounts](https://files.ontario.ca/volume1-eng.pdf#page=12) where the online summary differs.

Refresh only completed calendar-year returns. Verify each new annual schedule, record dated source references, extend coverage checks in `tests/retirement.test.ts` and run the test suite. CRA current and last year URLs roll forward.
