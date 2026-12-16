# Deploy Nest event-stack API to Google Cloud Run

Replace the dormant [Render](https://render.com) service `nx-event-stack-nest` (`render.yaml`) with Cloud Run. **Neon** stays the database (`DATABASE_URL` in Secret Manager). Frontends stay on Vercel; only the API host changes.

## Why Cloud Run (for platform-command)

| Factor | Cloud Run | Render (current) |
|--------|-----------|------------------|
| Scale to zero | Yes (`min-instances=0`) | Free tier sleeps; Nest blueprint idle |
| Cold start | Acceptable for demo API; health on `/health` | Similar on free tier |
| Cost | Generous free tier + request-based CPU billing with `--cpu-throttling` | Free plan; blueprint `autoDeployTrigger: off` |
| Ops | Same container as local Docker; GitHub Actions via WIF (no JSON keys) | Shell build on Render |

## Project defaults (Tess)

| Setting | Value |
|---------|--------|
| Project ID | `project-824af7c0-03b4-49d8-8d8` |
| Project number | `1044756887321` |
| Billing account | `01412D-74279A-773CB8` |
| Region | `asia-east1` |

CI reads **GitHub repository variables** (not these literals). Defaults above are embedded in `scripts/gcp/bootstrap.sh`.

## Environment & secrets (api-server)

What the Nest app reads and whether it **boots** without each value (startup only checks `DATABASE_URL`).

| Name | Required to boot? | Role |
|------|-------------------|------|
| `DATABASE_URL` | **Yes** | Postgres (Neon). Migrations run in **deploy workflow** before Cloud Run rollout (not in the container). |
| `CORS_ORIGIN` | No | Browser CORS allowlist (comma-separated). Defaults in code to Vercel portal + localhost if unset. |
| `AUTH_JWT_AUDIENCE` | No | Better Auth JWT `aud` verification. Default `event-stack-api`. |
| `AUTH_JWT_ISSUER` | No | JWT issuer URL. With `AUTH_JWKS_URL` / `BETTER_AUTH_URL`, enables user JWT auth. |
| `AUTH_JWKS_URL` | No | JWKS URL; if omitted but issuer set, derived as `{issuer}/api/auth/jwks`. |
| `BETTER_AUTH_URL` | No | Fallback issuer when `AUTH_JWT_ISSUER` unset. |
| `ADMIN_API_TOKEN` | No | Server-to-server admin bearer. If unset, admin bearer is **rejected** (fail closed); app still starts. |
| `EVENT_STACK_CMS_DEV_AUTH` | No | **Unused** in current code (removed in identity runbook). Harmless if set for Render parity. |
| `NODE_ENV` / `PORT` / `HOST` | No | Set by image / Cloud Run (`production`, `8080`, `0.0.0.0`). |

**Live Render today** (per operator): `AUTH_JWT_AUDIENCE`, `CORS_ORIGIN`, `DATABASE_URL`, `EVENT_STACK_CMS_DEV_AUTH`, `NODE_VERSION` only — no `ADMIN_API_TOKEN` / JWKS / issuer / `BETTER_AUTH_URL` in production.

### How CI applies them

[`scripts/gcp/resolve-cloud-run-env.sh`](../../scripts/gcp/resolve-cloud-run-env.sh):

1. **Always** mounts `DATABASE_URL` from Secret Manager (fails deploy if no ENABLED version).
2. **Optionally** mounts `ADMIN_API_TOKEN`, `AUTH_JWKS_URL`, `AUTH_JWT_ISSUER`, `BETTER_AUTH_URL` only when that secret has an ENABLED version.
3. Sets plain env: `NODE_ENV`, `CORS_ORIGIN`, `AUTH_JWT_AUDIENCE`, and any of `AUTH_JWT_ISSUER`, `AUTH_JWKS_URL`, `BETTER_AUTH_URL`, `EVENT_STACK_CMS_DEV_AUTH` from **GitHub variables** when not mounted as secrets.

`GITHUB_BUDGET_PAT` is for the budget kill-switch function only — **not** on the API service.

## One-time operator setup

```bash
export BUDGET_NOTIFICATION_EMAIL='you@example.com'   # optional; omit → skip kill switch
bash scripts/gcp/bootstrap.sh
```

Add **only** `DATABASE_URL` secret version before first deploy unless you intentionally enable optional secrets / vars.

```bash
PROJECT=project-824af7c0-03b4-49d8-8d8
printf '%s' 'NEON_DSN' | gcloud secrets versions add DATABASE_URL --data-file=- --project="$PROJECT"
```

### GitHub repository variables

**GCP / deploy (from bootstrap):** `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT`, optional `GCP_ARTIFACT_REPO`, `GCP_CLOUD_RUN_SERVICE`, `GCP_CORS_ORIGIN`.

**API plain env (optional, match Render):**

| Variable | Meaning |
|----------|---------|
| `AUTH_JWT_AUDIENCE` | JWT audience (default `event-stack-api` in workflow if unset) |
| `AUTH_JWT_ISSUER` | Portal origin for JWT issuer (when not using secret) |
| `AUTH_JWKS_URL` | JWKS URL (when not using secret) |
| `BETTER_AUTH_URL` | Portal URL fallback for issuer |
| `EVENT_STACK_CMS_DEV_AUTH` | Legacy Render key; no-op in code |

Until `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER`, and `GCP_DEPLOY_SERVICE_ACCOUNT` are set, [deploy workflow](../../.github/workflows/deploy-api-cloud-run.yml) **skips deploy** without failing.

Fresh prod DB baseline and reset flow: [neon-migration-p3009.md](neon-migration-p3009.md). Read-only checks: [db-migrate-diagnose](../../.github/workflows/db-migrate-diagnose.yml) workflow.

## Container image

```bash
docker build -f apps/api-server/Dockerfile -t nx-event-stack-api .
```

Node **24**, multi-stage, non-root `nestjs`, `0.0.0.0:$PORT`. Health: `GET /health`.

## Point frontends at the new API

Operator checklist: [vercel-cloud-run-cutover.md](vercel-cloud-run-cutover.md).

`https://<cloud-run-url>/api` → Vercel `NEXT_PUBLIC_API_BASE_URL` (portal), `EVENT_STACK_NEST_URL` (CMS BFF). Set `EVENT_STACK_LABELLED_DEMO_BFF=0` on portal when using Nest.

## Cost guard ($5/month)

See [`infra/gcp/budget-killswitch/README.md`](../../infra/gcp/budget-killswitch/README.md). Function runtime: **nodejs24**.

## Retire Render

Verify Cloud Run, repoint frontends, leave Render blueprint idle until platform-command retires it.