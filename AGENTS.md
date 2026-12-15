# Project working instructions

1. Read `CONTEXT.md` and the relevant documents in `docs/` before modifying this project.
2. Update `docs/TODO.md`, `docs/DONE.md`, and `docs/UNCERTAINTIES.md` as work progresses. Keep architectural context current. Document deferred security, scale, and performance work in `docs/ENGINEERING.md`.
3. This is a local, single-household input app. No financial calculations, account eligibility rules, or public deployment unless requested.
4. All fields remain optional. Distinguish blank from zero. Enforce zero-to-four accounts per type and owner on both client and server.
5. Never commit `.wrangler/`, real household data, database files, exports, secrets, or local runtime logs. Never reset existing data for a test.
6. Preserve a clean, readable, keyboard-accessible interface suitable for older adults. Verify representative desktop and mobile layouts when UI changes.
7. Run checks appropriate to the change. For data model or persistence changes, run `npm test`, `npm run typecheck`, and API checks against a disposable or safely restored local plan. Run a build for framework changes.
8. Prefer small, explicit boundaries between fields, validation, UI, API, and storage. Avoid speculative production infrastructure. Record meaningful assumptions instead of blocking on minor choices the user has authorized us to make.
