# Cutover: Vercel frontends → Cloud Run API (PR C)

Nest **event-stack API** is on **Google Cloud Run**. **Neon** host `ep-broad-moon-awmq3y5u` is production (`DATABASE_URL` in GCP Secret Manager). **Render is retired.**

Replace Render / labelled-demo BFF URLs with the Cloud Run service URL.

## 1. Cloud Run URL

After a successful deploy:

```bash
gcloud run services describe nx-event-stack-nest \
  --project=project-824af7c0-03b4-49d8-8d8 \
  --region=asia-east1 \
  --format='value(status.url)'
```

Use **`https://<that-host>/api`** as the API base (trailing `/api`, no trailing slash on host).

Example shape: `https://nx-event-stack-nest-1044756887321.asia-east1.run.app/api`

## 2. Consumers

| Consumer | Reads API via | Reads DB directly |
|----------|---------------|-------------------|
| **event-portal** (Vercel) | `NEXT_PUBLIC_API_BASE_URL` → Nest `GET /api/events`, checkout, etc. | `DATABASE_URL` — exhibition search, weekly digest SQL, **LINE** catalog search |
| **event-cms** (Vercel / static) | Vite BFF `EVENT_STACK_NEST_URL` → Nest (organizer JWT) | No (browser → `/cms-api` only) |
| **LINE webhook** | Portal route `/api/line/webhook` | Same as portal `DATABASE_URL` |
| **collect-taipei / collect-tokyo** (GitHub Actions) | Prisma → Neon | `COLLECTOR_DATABASE_URL` (+ optional `DATABASE_URL` for migrate) |

Nest **Cloud Run** uses Secret Manager `DATABASE_URL` only on the server; frontends do not send the DSN to the browser.

## 3. GitHub (repository)

| Name | Where | After cutover |
|------|--------|----------------|
| `GCP_CORS_ORIGIN` | **Variables** | Must include production portal + CMS origins (see §5) |
| `GCP_*` | Variables | Unchanged (see [gcp-cloud-run.md](gcp-cloud-run.md)) |
| `AUTH_JWT_AUDIENCE` | Variable | `event-stack-api` (default) |
| `AUTH_JWT_ISSUER` | Variable | `https://nx-event-portal.vercel.app` (if JWT enabled on API) |
| `AUTH_JWKS_URL` | Variable or secret | `https://nx-event-portal.vercel.app/api/auth/jwks` (if not using secret mount) |
| `DATABASE_URL` | **Secret** (collectors) | Neon **ep-broad-moon** DSN if migrate step should run (optional) |
| `COLLECTOR_DATABASE_URL` | **Secret** | Same Neon DSN for collector jobs |

## 4. Vercel — event-portal (`nx-event-portal`)

Set in the **Production** environment:

| Variable | Value |
|----------|--------|
| `NEXT_PUBLIC_API_BASE_URL` | `https://<cloud-run-host>/api` |
| `EVENT_STACK_LABELLED_DEMO_BFF` | `0` |
| `DATABASE_URL` | Neon **ep-broad-moon** connection string (server-only; same as GCP secret) |
| `BETTER_AUTH_URL` | `https://nx-event-portal.vercel.app` (if not already) |
| `BETTER_AUTH_SECRET` | *(unchanged)* |

Keep existing LINE / OAuth vars (`LINE_CHANNEL_*`, `NEXT_PUBLIC_LINE_*`, Google OAuth, etc.) unless docs say otherwise.

**Remove / stop using:** any `onrender.com` API URL. Do not point `NEXT_PUBLIC_API_BASE_URL` at `nx-event-stack-api.vercel.app` unless intentionally on api-mock.

## 5. Vercel — event-cms (`nx-event-cms`)

Production:

| Variable | Value |
|----------|--------|
| `EVENT_STACK_NEST_URL` | `https://<cloud-run-host>/api` |
| `BETTER_AUTH_URL` | `https://nx-event-portal.vercel.app` |
| `VITE_AUTH_URL` | `https://nx-event-portal.vercel.app` (if used) |

`VITE_API_BASE_URL` stays `/cms-api` in production build (BFF); do not set it to Render.

Optional BFF CORS: `CMS_BFF_ORIGIN` = `https://nx-event-cms.vercel.app`

## 6. GCP CORS on the API

GitHub variable **`GCP_CORS_ORIGIN`** (deployed as Cloud Run `CORS_ORIGIN`) should include at least:

```text
https://nx-event-portal.vercel.app,https://nx-event-cms.vercel.app,http://localhost:3000,http://localhost:3002,http://localhost:3004
```

Redeploy Cloud Run after changing `GCP_CORS_ORIGIN`.

## 7. Verification (operator)

1. `curl -sS "https://<cloud-run-host>/health"`
2. `curl -sS "https://<cloud-run-host>/api/events?limit=3"`
3. Portal: `https://nx-event-portal.vercel.app/zh-TW/events` — Metalcraft cards from Nest
4. CMS event list loads; browser devtools **no CORS** errors on API
5. LINE query (if configured) returns seeded `event_mc_anvil_open`

## 8. Render / old Neon

- Render service **suspended** — no repo action.
- **Do not** connect to the old Render Neon DSN from CI or Vercel.

## Related

- [neon-migration-p3009.md](neon-migration-p3009.md) — reset + seed + deploy order
- [gcp-cloud-run.md](gcp-cloud-run.md) — GCP deploy