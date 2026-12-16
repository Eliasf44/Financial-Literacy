# Financial Literacy

A simple local app for collecting, saving, and editing a household's financial planning assumptions. Designed with retirement planning in mind. All inputs are optional and monetary amounts are in CAD.

Use **Retirement simulation** to compare up to 35 years of Canadian stock and bond returns and inspect Ontario and federal income tax brackets. Try 1991–2025 for a complete example. See [data sources and limitations](docs/HISTORY.md) before interpreting pre-credit estimates.

## Run locally

Install Node.js 22.13 or newer, then run:

```sh
npm install
npm run dev
```

Open **http://localhost:5173** in a browser. Use **Save changes** to persist your entries on this computer. No account or login is required.

The first start creates a local SQLite database through the D1 emulator. Data persists under the ignored `.wrangler/` directory across server restarts. Keep that directory when updating the app. **Download a copy** exports current entries as JSON; importing them is a future feature.

## Current feature

- Optional household details for two partners.
- Zero to four TFSA, RRSP, DPSP, and LIRA accounts per partner.
- Family RESP accounts with multiple beneficiaries, cash sweep accounts, properties, and mortgages/loans.
- Repeated one-time payments, linked properties, removal confirmation and undo.
- Explicit saves, unsaved-change feedback, and protection against stale-tab overwrites.
- Desktop and mobile layouts with all categories visible.

This version records information only. Financial projections and tax/account rules are outside the current scope.

## Project notes

Start with [CONTEXT.md](CONTEXT.md). Use [remaining work](docs/TODO.md), [completed work](docs/DONE.md), [uncertainties](docs/UNCERTAINTIES.md), and [engineering decisions](docs/ENGINEERING.md) when continuing development. [AGENTS.md](AGENTS.md) contains instructions for future coding sessions.

## Development

React + TypeScript, Vinext/Vite with a Next-compatible App Router, and a local API backed by SQLite through D1 emulation. The server binds to loopback and is intended for local development. No cloud deployment is configured.

```sh
npm run typecheck
npm test
npm run test:api  # requires the local development server
npm run build
```

Personal financial information, exports, environment files, databases, and local logs must never be committed to the public repository. The app has no authentication or user isolation; see [engineering notes](docs/ENGINEERING.md) before considering hosted use.
