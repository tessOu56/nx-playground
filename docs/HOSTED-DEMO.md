# Hosted event stack

Public C-end is a **labelled demo** on Vercel Hobby. The public portal talks to Hobby `nx-event-stack-api` in **memory** (`EVENT_STACK_STORE=memory`, no `DATABASE_URL`). Catalog comes from fixtures.

Local Nest + Postgres remains the interview / future money spine. Do not point live ECPay at Hobby mock.

## Public URLs

| Piece | URL | Role |
| --- | --- | --- |
| Event portal (production target) | https://nx.tess-portfolio.workers.dev | Cloudflare Workers (main only; not live until secrets and a successful deploy). Canonical SEO origin — [seo-aeo-standard.md](./seo-aeo-standard.md) |
| Event portal (preview) | https://nx-event-portal.vercel.app/zh-TW/events | Vercel preview/test (all branches); currently reachable public demo |
| Event CMS (optional) | https://nx-event-cms.vercel.app | Organizer sandbox (static Vite; BFF needs separate wiring) |
| Hobby api-mock | https://nx-event-stack-api.vercel.app/api | Memory catalog + mock pay / tickets |
| Nest API (Cloud Run) | [`vercel-cloud-run-cutover.md`](deploy/vercel-cloud-run-cutover.md) | Production catalog + registration API (Neon ep-broad-moon) |

## Deployment split (event-portal)

| Environment | Platform | URL | Branch |
|-------------|----------|-----|--------|
| Production | Cloudflare Workers | https://nx.tess-portfolio.workers.dev | main only |
| Preview/Test | Vercel | https://nx-event-portal.vercel.app | all branches |

**Production deploys** are configured in `.github/workflows/deploy-cloudflare-event-portal.yml` after CI passes on `main`. The workflow uses `@opennextjs/cloudflare` to build a Worker bundle for the `nx` Worker. Origins live in `DEPLOYMENT_URL_DEFAULTS` (`eventPortal` for Vercel preview/test, `eventPortalWorker` for the Worker).

**Secrets required before the first production deploy:**
- `CLOUDFLARE_API_TOKEN` — Workers deploy token with `Workers Scripts:Edit` permission
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID

Those GitHub Actions secrets are not present yet. Until they are added and a main-branch deploy succeeds, the Worker URL is not a live portal. Preview and test stay on Vercel. The existing Cloudflare Pages project `nx-playground` is unchanged.

Guest demo orders are stored in the browser (`nx-labelled-demo-orders-v1`). `/zh-TW/orders` lists those orders even when a Hobby serverless instance no longer has the in-memory row. The wallet does not sync across devices.

Public portal `NEXT_PUBLIC_API_BASE_URL` = Hobby `/api` when that project is a real mock. If `nx-event-stack-api.vercel.app` is serving the Next portal instead of api-mock, event-portal uses a **same-origin labelled-demo BFF** (`/api/events`, memory `api-fixtures`). That BFF is **not** the Nest funds path and must not be described as a money API. Local CMS calls same-origin `/cms-api`; the Vite BFF verifies a Better Auth organizer session and forwards a short-lived JWT to Nest (`EVENT_STACK_NEST_URL`, default `http://localhost:3001/api`). Do not create a fifth Vercel project.

**Fixture updates:** edit `libs/api-fixtures/src/events.json` (and keep `apps/api-mock/src/data/events.json` in sync). Redeploying `nx-event-stack-api` refreshes the dedicated mock; the portal BFF reads bundled fixtures on the next portal deploy. Check portal `GET /api/health` for `catalogEvents` + `labelledDemo: true`. Until the dedicated mock is a real api-mock, event-portal merges / falls back to bundled fixtures for labelled demo fields (speakers, venue, organizer).

Local CMS → Nest (browser never holds the admin token):

```
EVENT_STACK_NEST_URL=http://localhost:3001/api
VITE_AUTH_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks
AUTH_JWT_ISSUER=http://localhost:3000
ADMIN_API_TOKEN=<local server-only token for cron/collector only>
```

## Vercel vs Render

| Project | Root | Role |
| --- | --- | --- |
| `nx-event-portal` | monorepo (`vercel.event-portal.json`) | Public Next |
| `nx-event-cms` | monorepo (`vercel.event-cms.json`) | Organizer CMS static build (`dist/apps/event-cms`) |
| `nx-event-stack-api` | `apps/api-mock` | Mock only |
| `nx-event-stack-nest` | repo `render.yaml` | Nest + Prisma + Neon `DATABASE_URL` |

Do not name a Vercel project `platform-command`, `platform-api`, `plinth`, or `metalcraft-platform`.

Hosted portal without owner LIFF env is a **labelled demo** (`user_demo`). Binding real LINE attendees needs STOP-013 on **tessOu56** LINE Developers — never another company's channel. Nest does not host LINE webhooks. The Official Account Messaging webhook lives on **event-portal** (`/api/line/webhook`) and shares exhibition search with the catalog (`GET /api/exhibitions/search`). With `DATABASE_URL` it uses Neon FTS (CJK bigrams + `pg_trgm`); with optional embedding env it hybrid-ranks FTS against pgvector cosine; without `DATABASE_URL`, sample fixtures. See [`docs/runbooks/line-bot.md`](./runbooks/line-bot.md).

Taipei catalog rows are collected from [文化部開放資料](https://cloud.culture.tw/) exhibition JSON (Taipei City only; summary + link, not full copyrighted text). Cron: `.github/workflows/collect-taipei.yml` (secret `COLLECTOR_DATABASE_URL`, role `event_collector`). Tokyo rows use official museum/RSS/open-data collectors (`.github/workflows/collect-tokyo.yml`; sources in `tools/collectors/tokyo/SOURCES.md`). See [`docs/runbooks/line-bot.md`](./runbooks/line-bot.md) for the one-time role password + secret steps.

Public C-end uses Hobby **memory** api-mock for the fixture catalog. Nest + Neon is the write path for CMS and collectors.

### One-time: Vercel project `nx-event-cms` (no CLI token on agent VMs)

Cloudflare Pages in this repo only builds sandbox demos (`pages.yml`: angular-dashboard / vue-motion / MFE), **not** event-cms. Use a second Vercel project on the same GitHub repo:

| Setting | Value |
| --- | --- |
| Project name | `nx-event-cms` |
| Framework | Other |
| Root directory | repository root |
| Build & development settings | Import `vercel.event-cms.json` **or** set Install `pnpm install --frozen-lockfile`, Build `pnpm exec nx build @nx-playground/event-cms --skip-nx-cache`, Output `dist/apps/event-cms` |
| SPA routing | Rewrite `/(.*)` → `/index.html` (included in `vercel.event-cms.json`) |

**Production env (minimum for sandbox UI + fixture market view):**

| Variable | Example | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://nx-event-stack-api.vercel.app/api` | Mock BFF when wired; for labelled-demo-only, point at a mock that serves `GET /events` |
| `VITE_AUTH_URL` | `https://nx-event-portal.vercel.app` | Better Auth UI origin for organizer login redirect |
| `VITE_EVENT_STACK_LABELLED_DEMO_BFF` | `1` | Optional: align with portal labelled-demo fixtures when Nest is unreachable |

Organizer **write** paths still need local Nest or hosted Nest (`EVENT_STACK_NEST_URL` on the CMS Vite BFF in dev; production wiring is owner-driven). The **Market analysis** page (`/ops/market`) reads the full catalog (including Taipei/Tokyo `source: sample` rows); the public portal lists **Metalcraft** fixtures only.

## Reset

- Local Nest: `make db-up && ./scripts/env-setup.sh && make seed`
- Hosted Nest: Prisma `migrate deploy` on Render build; seed separately if tables are empty
