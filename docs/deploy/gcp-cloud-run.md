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

CI reads **GitHub repository variables** (not these literals). Defaults above are embedded in `scripts/gcp/bootstrap.sh` so an operator can run one script after `gcloud auth login`.

## One-time operator setup

```bash
# From repo root, after: gcloud auth login
export BUDGET_NOTIFICATION_EMAIL='you@example.com'   # optional; omit → skip kill switch
# export SKIP_BUDGET_KILLSWITCH=1                    # optional
bash scripts/gcp/bootstrap.sh
```

The script is **idempotent**: APIs, Artifact Registry, service accounts, WIF pool/provider, Secret Manager **containers**, and (if email set) the [$5 budget kill switch](infra/gcp/budget-killswitch/README.md). It prints the exact **GitHub Actions variables** to paste.

### Secret versions (manual, from Render)

Create containers only in bootstrap. Copy **names** from Render → `nx-event-stack-nest` → Environment (see `render.yaml`):

| Secret name | Purpose |
|-------------|---------|
| `DATABASE_URL` | Neon Postgres DSN (direct/unpooled for migrations) |
| `ADMIN_API_TOKEN` | Server-to-server admin bearer (collectors) |
| `AUTH_JWKS_URL` | Better Auth JWKS |
| `AUTH_JWT_ISSUER` | JWT issuer (portal origin) |
| `BETTER_AUTH_URL` | Portal public URL |
| `GITHUB_BUDGET_PAT` | Fine-grained PAT `issues:write` on `tessOu56/nx-playground` (kill switch only) |

```bash
PROJECT=project-824af7c0-03b4-49d8-8d8
printf '%s' 'VALUE_FROM_RENDER' | gcloud secrets versions add DATABASE_URL --data-file=- --project="$PROJECT"
# repeat for each secret
```

Non-secret env on Cloud Run (set by workflow): `NODE_ENV`, `AUTH_JWT_AUDIENCE=event-stack-api`, `CORS_ORIGIN`.

### GitHub repository variables

Set under **Settings → Secrets and variables → Actions → Variables** (bootstrap prints these):

| Variable | Example / notes |
|----------|-----------------|
| `GCP_PROJECT_ID` | `project-824af7c0-03b4-49d8-8d8` |
| `GCP_PROJECT_NUMBER` | `1044756887321` (reference only; WIF provider string uses it) |
| `GCP_REGION` | `asia-east1` |
| `GCP_WIF_PROVIDER` | `projects/1044756887321/locations/global/workloadIdentityPools/github/providers/github-actions` |
| `GCP_DEPLOY_SERVICE_ACCOUNT` | `github-cloud-run-deploy@project-824af7c0-03b4-49d8-8d8.iam.gserviceaccount.com` |
| `GCP_RUNTIME_SERVICE_ACCOUNT` | `nx-event-stack-api@project-824af7c0-03b4-49d8-8d8.iam.gserviceaccount.com` |
| `GCP_ARTIFACT_REPO` | `nx-playground` (optional) |
| `GCP_CLOUD_RUN_SERVICE` | `nx-event-stack-nest` (optional) |
| `GCP_CORS_ORIGIN` | Vercel portal + local dev origins (optional) |

Until `GCP_PROJECT_ID`, `GCP_WIF_PROVIDER`, and `GCP_DEPLOY_SERVICE_ACCOUNT` are set, [`.github/workflows/deploy-api-cloud-run.yml`](../../.github/workflows/deploy-api-cloud-run.yml) **skips deploy** without failing.

## Container image

```bash
docker build -f apps/api-server/Dockerfile -t nx-event-stack-api .
```

Node **24**, multi-stage, non-root user `nestjs`, listens on `0.0.0.0:$PORT` (default `8080`). Entrypoint runs `prisma migrate deploy` then `node dist/apps/api-server/main.js`.

Health: `GET /health` (also `GET /api/health` via Nest controller). Render `healthCheckPath` matches `/health`.

## CI deploy

Workflow: **Deploy event-stack API (Cloud Run)** on `main` when `apps/api-server/**` changes.

- Build → push `asia-east1-docker.pkg.dev/.../api-server:$SHA`
- Deploy: `min-instances=0`, `max-instances=2`, `concurrency=40`, CPU throttling, secrets via `--set-secrets=...:latest`

## Point frontends at the new API

After first deploy, read the service URL:

```bash
gcloud run services describe nx-event-stack-nest \
  --region=asia-east1 \
  --project=project-824af7c0-03b4-49d8-8d8 \
  --format='value(status.url)'
```

Set **`https://<url>/api`** (include `/api` prefix) on Vercel:

| App | Env vars |
|-----|----------|
| event-portal | `NEXT_PUBLIC_API_BASE_URL` |
| event-cms | `VITE_API_BASE_URL`, `EVENT_STACK_NEST_URL` (BFF upstream) |

Local: `docs/EVENT-STACK-DEMO.md` unchanged (`http://localhost:3001/api`).

## Cost guard ($5/month)

Pub/Sub + Cloud Function scales Cloud Run **`maxInstanceCount` to 0** at 100% of a $5 budget; email via Billing; GitHub issue via `GITHUB_BUDGET_PAT`. See [`infra/gcp/budget-killswitch/README.md`](../../infra/gcp/budget-killswitch/README.md).

Restore API:

```bash
gcloud run services update nx-event-stack-nest --region=asia-east1 --max-instances=2
```

## Retire Render (when Cloud Run is verified)

1. Confirm Cloud Run `/health` and portal/CMS against new base URL.
2. Leave Render service **off** (`autoDeployTrigger: off` already); do not delete the Blueprint until platform-command says so.
3. Update any docs/links that still say `nx-event-stack-nest.onrender.com` (e.g. api-client tests/fixtures) in a follow-up.

Do **not** change Vercel/Cloudflare in this path unless updating API URL env vars.