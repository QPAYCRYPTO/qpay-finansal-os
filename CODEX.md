# QPAY Financial OS — Backend (Codex Rules)

## Golden Rules
- Do NOT commit or print secrets. Never add .env or any credentials to the repo.
- Keep main stable. All work must be done on a feature branch and delivered as a PR.
- Prefer minimal diffs. Do not refactor unrelated areas.
- Follow the existing folder architecture. Do not invent new layers or move files without a clear reason.
- Keep TypeScript strictness and existing patterns consistent.

## What NOT to touch
- Do not modify Prisma migrations already committed under prisma/migrations/* unless explicitly requested.
- Do not change environment contract unless requested (keys in .env stay out of repo).
- Do not add build outputs (dist/, uild/) or logs.

## Project Layout (high level)
- src/core/* : core utilities, config, errors, logger, server wiring
- src/domain/* : business domains (admin, merchant, payments, policy, treasury, integration, ledger)
- src/routes/* : route composition
- prisma/* : schema + migrations + seed

## How to propose changes
- Always explain the plan first (short).
- Provide changes as small patch sets (focused).
- If something is ambiguous, choose the safest minimal change.

