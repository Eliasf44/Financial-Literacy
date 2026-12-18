# Uncertainties and provisional decisions

## Retirement comparison
- Assumed S&P/TSX Composite and FTSE Canada Universe Bond total returns, annual rebalancing and nominal CAD. Confirm whether the user wants other benchmarks, fees or inflation adjustments.
- Assumed one constant taxable income per individual scenario, using pre-credit brackets and a pre-2000 Ontario approximation. Confirm whether later work should model income by partner and year, credits, premiums and surtaxes. No withdrawals are inferred.
- The example opens two years from now for 30 years. It is illustrative and can be changed. Confirm whether a future version should suggest a date from household details instead.
- A future plan uses the most recent complete market window by default. A fully covered past plan keeps its original calendar years. A change in duration resets the optional history choice.
- The requested fixed rate is a single nominal portfolio return after fees. Savings at retirement and yearly withdrawals are independent optional CAD inputs. Confirm whether to connect them to account balances, pensions, taxes or inflation later.
- Withdrawals happen before growth, once each year. The most difficult historical period is the one with the earliest missed withdrawal or, if all are covered, the least money left. The model only uses full periods. Shorter crashes at the start of a longer plan would require separate assumptions.
- Historical taxes are labelled by their own years. Year by year offers the latest available schedule as an alternative. No future tax is estimated.

Last updated: 2026-12-16. The user explicitly authorized best assumptions. These are changeable product choices, not confirmed financial rules.

Cloud setup: source commit b3547c7 is verified on GitHub. Project cloud execution remains unverified; the environment listing exposes only Default environment. The current setup chat is local Windows. Use Node 24 provisionally to match prior development; validate Linux installation and D1 emulation in cloud before declaring readiness.

Confirmed blocker: the cloud repository picker does not list Financial-Literacy. Its Manage GitHub connections flow requests installing/authorizing ChatGPT Codex Connector, separately from working local Git credentials. User participation is needed for this permission grant; limit repository selection to Financial-Literacy. No grant has been submitted.

| Topic | Current assumption | What to confirm later |
| --- | --- | --- |
| Technology | React/TypeScript with a local API and SQLite via D1 emulation | Longer-term hosting and stack preferences |
| Save behavior | Explicit Save changes; unsaved-change warning; no autosave | Whether autosave would be easier |
| Partner 2 | Always visible, all details blank/optional; accounts independently removable | Whether to hide the partner entirely |
| Household details | Optional names, birth years, retirement ages, province/territory | Exact profile fields and date-of-birth precision |
| Planning dates | Optional planning year and balance reference date | Whether a default year/reference date is desired |
| TFSA contributions | Total across an editable start/end period; start defaults to 2026 from the original request | Annual versus period-total versus historical contributions; rollover of the 2026 default |
| Rates | Annual percentages; growth labelled after fees across TFSA/RRSP/LIRA/RESP/home | Gross/net fees and nominal/inflation-adjusted values for each type |
| Present value | RRSP annual contribution entered in today's dollars; no inflation calculation | Base year, inflation assumptions, and timing |
| RRSP/DPSP/LIRA conversion | Age is recorded without any automatic conversion or destination | Destination account types and applicable rules |
| DPSP | Annual employer contribution in dollars; no growth-rate input, matching the original request | Percentage-based contributions or an additional growth field |
| Contribution periods | Start/end years for TFSA, RRSP, DPSP, RESP | Whether different accounts need other schedules |
| LIRA jurisdiction | All Canadian provinces/territories, Federal, Other / unsure | Intended options and which jurisdiction governs each account |
| RESP “WG” | Not used in interface because its meaning is unknown; Family RESP used instead | Meaning of WG and preferred label |
| RESP purchase year | Displayed as Purchase / opening year | Intended purchase event |
| Beneficiaries | Repeatable names only; practical cap of 30 | Birth dates, relationships, allocation shares, different cap |
| Shared account limits | Up to four RESP, cash, home, and loan records per household | Original four-account limit was clearest for registered accounts; confirm shared limits |
| Cash sweep | Name and annual interest rate only, multiple people permitted | Balance field and number of accounts per person |
| Family ownership | Shared household records; no legal ownership percentages | Joint versus individual ownership and allocation percentages |
| Home type | Free text | Preferred dropdown choices |
| Sale plan | Optional Yes/No/Unsure plus independent sale year | Whether year should hide or clear when sale is No |
| Loan/payment types | Free text | Allowed categories, frequency, principal/interest meaning |
| Linked property | Select a recorded home; removing a home clears the link and retains the loan | Other collateral types and linking behavior |
| One-time payments | Repeatable year, manually entered CAD amount, Yes/No/Unsure payoff flag; cap 100 | Whether three entries is a fixed limit; automatic payoff calculation |
| Validation | Format checks, nonnegative money/ages/years, whole ages/years, ordered year ranges, negative rates permitted | The user explicitly deferred exact validation rules; no contribution/age/tax limits enforced |
| Empty values | Blank means unknown/not entered, while zero remains explicit zero | Whether an explicit Unknown option is needed |
| Language and style | English; quiet green/slate palette, original leaf on a sage book with a gold bookmark, large labelled controls, all sections visible | French, theme, guided flow, or section collapsing |
| Export | JSON download contains current entries, including unsaved edits | Import/restore flow and preferred export formats |
| License | None selected | Whether to apply an open-source license before reuse by others |

No legal, tax, contribution-room, eligibility, or retirement calculations are implied by this form. Before adding financial rules, research current authoritative Canadian sources and record their dates.
