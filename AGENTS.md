# AGENTS.md — nx-playground

## Purpose

Nx monorepo for the **event + commerce integration stack**: `event-portal`, `event-cms`, `api-server`, `auth`.

**Planning SSOT is not this repo.** Stages and tickets live in private **platform-command** (`planning/projects/nx-playground.md`). Setup: `docs/DEV-ENVIRONMENT.md`, `docs/EVENT-STACK-DEMO.md`, `docs/CONTRACT-PIPELINE.md` — not a public roadmap.

**Tickets are not tracked here.** Paste the central ticket when implementing.

## Before coding

1. Runnable how-to: `docs/EVENT-STACK-DEMO.md` (interview path) · `docs/DEV-ENVIRONMENT.md` · `docs/CONTRACT-PIPELINE.md`.
2. Mirror status: `docs/ECOSYSTEM.md` — Angular/Vue independent repos; do not double-write.
3. Design system: consume `explore-design-sdk`; this repo’s `libs/design-system` is one adapter.
4. Long specs → link only; do not revive a public roadmap.
5. Public crawler contract: [`docs/seo-aeo-standard.md`](docs/seo-aeo-standard.md) — 2026 SEO + AEO for `event-portal` (SSR metadata, typed origin `https://nx.tess-portfolio.workers.dev`, robots split, `/llms.txt`).

## Quick start

```bash
make setup          # or: pnpm install && scripts/env-setup.sh
# Platform differences: docs/DEV-ENVIRONMENT.md
pnpm dev:event-portal  # localhost:3000 (Better Auth /api/auth/*)
pnpm dev:event-cms     # localhost:3002 (organizer session via portal)
pnpm dev:api           # localhost:3001
pnpm dev:api-mock      # localhost:3011 (same OpenAPI, in-memory)
pnpm dev:auth          # localhost:3004 (redirects to portal login)
```

`profile` / `mobile-approvals` live under `labs/` (`.nxignore`); **no new features** until graduate tickets (platform-command T-228–230). Vue / Angular leftovers live under [`labs/`](labs/README.md) (legacy mirrors — do not extend). `apps/angular-dashboard` and `apps/vue-motion` are Nx imports of the satellite sandboxes (do not double-write features). `apps/mfe-host` + `apps/mfe-ui` are the Nx Module Federation reimplementation of [micro_frontends](https://github.com/tessOu56/micro_frontends) (Turbo/history not copied).

## Allowed

- `apps/event-portal`, `apps/event-cms`, `apps/api-server`, `apps/auth`, shared libs used by those apps, `docs/` how-to, `.cursor/`

## Forbidden

- Copying portal UI or agent-core from ai-search-portal into this repo
- New Angular/Vue features in both nx and the satellite repos
- New profile or mobile-approvals features (not event-stack)
- Committing `docs/platform-inbox/` (gitignored local-only path)
- Treating this repo’s PROJECT-PLAN as phase SSOT

## Integration

- SDK: `explore-design-sdk` (any framework)
- Portal HITL mobile mock is not event QR check-in

## 開發環境

- Node 24（`.nvmrc`/`engines` `>=24.22.1 <25`）· pnpm 11.28.8（`packageManager`，`corepack enable`）
- 平台差異：[docs/DEV-ENVIRONMENT.md](docs/DEV-ENVIRONMENT.md)
