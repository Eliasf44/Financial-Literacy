# Codex Cloud development handoff

Prepared 2026-12-16. Status: source b3547c7 verified on public GitHub; project cloud execution NOT yet verified. This setup chat runs locally on Windows and cannot continue executing while that computer sleeps.

Setup progress: handoff commit 81a23e6 was pushed successfully. The web cloud repository picker finds no Financial-Literacy repository. Manage GitHub connections opens Install & Authorize ChatGPT Codex Connector for Eliasf44. The user must review this grant, choose Only select repositories and Financial-Literacy, and complete authorization. Then retry environment creation. Existing local Git write access does not establish this separate cloud connection.

## Create the environment

In ChatGPT/Codex choose Work in > Cloud > Create environment, or Settings > Codex Cloud > Environments > Create environment. Select Eliasf44/Financial-Literacy and Get started. Keep access Only me, permit package-manager downloads, and do not add household records or app credentials. Use Node 24 (minimum supported 22.13).

Ask the setup agent to read AGENTS.md, CONTEXT.md, and docs before working. Install from the lockfile with `npm run install:ci`; clean clones use the portable execution profile. Do not copy the Windows node_modules or .sites-runtime directory. Record Node/npm versions and installation results.

## Verification in the cloud workspace

Run `npm test`, `npm run typecheck`, and `npm run build`. Start `npm run dev` on loopback in the fresh cloud checkout, then run `npm run test:api`. This API test temporarily edits and restores the document; only use synthetic data in cloud. Verify saving and persistence across a server restart, then stop the test server. Do not deploy or expose a public preview. Investigate failures without resetting any existing household data.

Record the environment name, checked-out commit, command results, and any failures in DONE.md/TODO.md. Review the prepared files and configuration, then Publish the environment. Start a new task from that published environment and verify a terminal command executes there, reporting OS, working directory, commit and test results. A configuration marked ready alone does not prove project execution.

## First cloud task prompt

> Work on Eliasf44/Financial-Literacy in this cloud environment. Read AGENTS.md, CONTEXT.md, docs/TODO.md, docs/DONE.md, docs/UNCERTAINTIES.md, docs/ENGINEERING.md, and docs/CLOUD.md. Report the cloud OS, working directory, Node version, and Git commit. Verify dependencies, seven data-contract tests, typecheck, build, API behavior and persistence using only synthetic data in the cloud checkout. Keep the app localhost-only. Do not upload personal records, deploy, or add product features. Update the handoff documents with actual results. Report any missing permission or setup step explicitly.

## Continuing work

Choose the published Financial Literacy environment for new cloud tasks; reopen an existing cloud chat to continue its saved working files. Give it the next product request and ask it to keep handoff documents current. Commit meaningful changes and use draft pull requests for review. Before returning to Windows work, inspect local Git status, fetch and review remote changes, and integrate without overwriting local work or touching .wrangler data. Cloud source changes do not synchronize the local household database.

Cloud tasks can run while Windows sleeps once actual cloud execution is verified; this does not move the current local chat into cloud or make the locally hosted app available while the PC is asleep.

Official references checked 2026-12-16: [Codex Cloud](https://learn.chatgpt.com/docs/cloud), [Cloud environments](https://learn.chatgpt.com/docs/environments/cloud-environments). The older /codex/cloud/environments documentation now describes legacy integration environments; use the current guide above for interactive cloud work.
