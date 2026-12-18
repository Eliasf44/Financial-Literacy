# Financial Literacy — project context

Read this first when resuming work in another chat. Last updated December 17, 2026 (America/Toronto).

## Purpose
Build a financial literacy app for people approaching retirement, usable by anyone. The first user is the project owner's father. The local plan now includes an optional retirement comparison. Read [historical data and methodology](docs/HISTORY.md) for the requested portfolio and base tax calculations. These run locally and independently of account balances. Existing plans can omit the retirement object. The app makes no personalized recommendations.

## Confirmed by the user
- Product name: **Financial Literacy**. Create a **public** GitHub repository; the URL-safe name is `Financial-Literacy` under the connected account `Eliasf44`.
- Work locally in a browser on this computer. No deployment, authentication, or multiple users is needed yet.
- Use Canadian dollars for all monetary inputs.
- Page title: **Planning Assumptions: Savings and Investments**.
- Everything is optional. Show all categories so users can decide what to keep or remove.
- Each partner can have zero to four accounts of each registered type (TFSA, RRSP, DPSP, LIRA).
- Use reasonable assumptions for unanswered details and document them. The user will refine them later.
- Keep separate Markdown files for context, remaining work, completed work, uncertainties, and deferred engineering concerns.
- Keep eventual growth in mind, but do not optimize the current app for production throughput or authentication.

## Current implementation
- Retirement starts with a date and duration. **Fixed return** uses one user-entered annual rate. **Year by year** replays Canadian stock and bond returns. Both can use optional starting savings and annual withdrawals. These amounts are entered separately from account balances. The sample dates leave the plan untouched until adopted or edited. Historical taxes are separate. See `components/retirement.tsx`, `components/retirement-results.tsx`, `lib/retirement.ts` and `lib/projection.ts`.
- React + TypeScript form, based on the supplied Vinext/Vite starter and Next-compatible App Router.
- `components/planner.tsx`: user interface, explicit save, removal confirmation, undo, export.
- `lib/plan.ts`: versioned data contract, field definitions, factories, shared validation.
- `app/api/plan/route.ts`: GET/PUT API with validation and conflict detection.
- `lib/plan-store.ts`: persistence boundary. One JSON document in a local D1/SQLite database; revision checks prevent silent overwrites from stale tabs.
- `.openai/hosting.json` enables the local `DB` binding. No Site was registered or published.
- The local development server binds to `127.0.0.1:5173`.
- Saved personal data lives in ignored `.wrangler/` state, never in tracked source. Do not delete or reset it to resolve development problems.
- One blank card for every personal type per partner and one per shared category is shown initially. A card is a removable form template, not evidence of an existing financial account.
- Monetary/rate values are strings, with empty strings representing unknown values. Do not coerce empty values to zero. Future calculations need an explicit decimal/money strategy.

## Working agreement
Read [TODO.md](docs/TODO.md), [DONE.md](docs/DONE.md), and [UNCERTAINTIES.md](docs/UNCERTAINTIES.md) before changes. Update those plus this file when decisions or architecture change. Record shortcuts in [ENGINEERING.md](docs/ENGINEERING.md). Keep user financial information out of examples, screenshots committed to Git, logs, and documentation.

## Commands
Install: `npm install` (Node 22.13+; development used Node 24). Run: `npm run dev`. Open `http://localhost:5173`. Checks: `npm run typecheck`, `npm test`, `npm run test:api` (requires server), `npm run build`.

## Repository status
Public repository: https://github.com/Eliasf44/Financial-Literacy. On 2026-12-16, live `git ls-remote origin` verified main at b3547c7720b68ed98131fe4c5e01b3e6bee84551, matching the clean local checkout. Earlier publication-blocker notes are historical. Cloud development is now requested; this setup chat still runs on Windows. Only the default cloud environment has been observed, and no project cloud execution has been verified. See docs/CLOUD.md for setup commands, verification criteria, and the continuation prompt. Cloud development does not authorize public app deployment or transferring household records.
