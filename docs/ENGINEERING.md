# Engineering decisions and deferred work

## Retirement history

New scenarios start in `fixed` mode. The optional comparison field accepts `replay` and `fixed`. The old `average25` value maps to `fixed` without inventing a percentage. Older documents without a mode retain replay. The optional fixed rate, opening savings and annual withdrawal are strings validated on client and server. A blank historical override uses a complete period automatically. An unavailable override shows a warning. The year slider, balance table mix and tax table selection are display state only.

The optional retirement field extends the existing JSON plan without a database migration. The same schema checks inputs in the UI and API. Only inputs persist. Derived values use the bundled tables and may change when historical data is corrected. See [HISTORY.md](HISTORY.md) for refresh steps. Calculations use integer cents and basis points for taxes and unrounded weighted rates for portfolio statistics.

Cash flows use integer cents, with a growth factor scaled by 100,000 to preserve weighted portfolio precision. The 35-year limit and 38-year dataset bound the historical scan to at most 38 windows for three mixes. No network lookups or household data transfers are needed. Before scaling, profile repeated scans during editing, version history for reproducibility, review benchmark redistribution rights and validate results independently. Protect financial inputs and exports before hosting.

## Current boundaries
- `lib/plan.ts`: serializable, schema-versioned plan; stable UUIDs for records and links; blank values preserved as strings.
- `components/planner.tsx`: form interactions. Field metadata is shared, so revised labels/options need not be reimplemented across cards.
- `/api/plan`: read and replace one validated document, with an expected revision.
- `lib/plan-store.ts`: SQLite storage behind read/write operations. Future persistence can replace this adapter.
- Local Cloudflare worker/D1 emulator comes from the supplied Vinext starter; there is no remote database or hosted Site.

## Deliberate local-only shortcuts

| Area | Current state | Required before broader use |
| --- | --- | --- |
| Identity | No sign-in, one household row | Authentication, per-household authorization, ownership rules, session management |
| Network | Dev server binds to loopback; same-origin write check | Production server/runtime, HTTPS, secure headers, deployment review; never expose this dev server as a public service |
| Data protection | Plain local SQLite data under ignored runtime state; no sensitive values logged by our API | Encryption strategy, data retention/deletion policy, consent/privacy needs, encrypted tested backups |
| Validation | Shared format/shape limits plus server checks; all user fields optional | Financial rules only after product confirmation and authoritative research; stronger abuse/body limits for public endpoints |
| Concurrency | One snapshot with conditional revision update; conflicts preserve local edits | Household-scoped transactions, conflict recovery UI, audit history, collaborative editing strategy if needed |
| Schema migrations | Version 1 JSON envelope, table initialized on demand | Explicit SQL/data migrations, legacy documents migration tests, import compatibility |
| Query shape | Whole document read/written | Normalize/index when actual search/reporting or multi-user requirements justify it |
| Performance | Small capped form, explicit saves, no load benchmark | Measure actual latency/throughput, bundle size, render cost; pagination/virtualization if plans grow |
| Reliability | Errors stay visible; no silent replacement after a failed read; export available | Automatic backup/restore, monitoring, structured redacted logs, offline draft recovery, conflict resolution |
| Development stack | Vinext beta and broad supplied starter dependencies | Reassess stability/support for deployment; trim unused packages and starter modules; dependency/security updates and CI |
| Accessibility | Labelled fields, visible focus, semantic grouping, responsive layouts, native modal, reduced-motion support | Screen-reader and zoom audits with representative users |
| Money | Exact input text retained; no projections or summation | Decimal or minor-unit arithmetic with explicit currency precision/rounding policy |

## Operational notes
Cloud development must use a fresh checkout and synthetic test entries only. Do not copy Windows .wrangler state, exports, credentials, or runtime logs into an environment snapshot. Keep environment access private and the development server bound to loopback. Cloud development does not change the deferred production-security work above. See CLOUD.md for the pending cloud verification procedure.

`npm run dev` persists local D1 state under `.wrangler/`. Back this up before changing binding names, migrations, or runtime configuration. Different dev/production-preview modes can use distinct emulator state paths; use the documented dev command for normal work. JSON downloads are manual copies; automatic import is not implemented yet. Do not upload local database files or plan exports to the public repository.

Tests that temporarily edit the local plan must preserve and restore the original document, use revision checks, and fail safely if another tab changes it.
