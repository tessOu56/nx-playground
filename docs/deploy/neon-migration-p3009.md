# Neon / Prisma P3009 — failed `20261019120000_exhibition_catalog`

Cloud Run revision startup fails when `prisma migrate deploy` hits **P3009** (a prior failed migration recorded in `_prisma_migrations`). This doc explains Render vs Cloud Run, how to **diagnose read-only**, and **proposed** operator fixes (not applied by CI).

## What failed

Typical log line:

```text
Error: P3009 migrate found failed migrations in the target database...
The `20261019120000_exhibition_catalog` migration started at ... failed
```

Migration SQL adds:

- Enum `ExhibitionRegion` (`TAIPEI`, `TOKYO`)
- Columns on `events`: `region`, `timezone`, `source`, `sourceUrl`, `externalId`, `contentHash`, `tags`, `priceText`, `lastSeenAt`
- Indexes: `events_source_externalId_key`, `events_region_idx`, `events_lastSeenAt_idx`

Source: [`apps/api-server/prisma/migrations/20261019120000_exhibition_catalog/migration.sql`](../../apps/api-server/prisma/migrations/20261019120000_exhibition_catalog/migration.sql).

## Where `migrate deploy` runs

| Path | When | Command |
|------|------|---------|
| **Cloud Run** | Container start | [`apps/api-server/docker/entrypoint.sh`](../../apps/api-server/docker/entrypoint.sh) → `npx prisma migrate deploy` then Node |
| **Render** | `startCommand` | [`render.yaml`](../../render.yaml) → [`scripts/render-event-stack-api.sh`](../../scripts/render-event-stack-api.sh) `start` → `pnpm exec prisma migrate deploy` then Node |
| **GitHub collectors** | Job step | `collect-taipei` / `collect-tokyo` workflows run `migrate deploy` before collectors |

Render and Cloud Run use the **same Neon** when `DATABASE_URL` matches. Both run migrations on **every new process start** (not at Render build time).

### Why Render can still serve while Cloud Run fails

P3009 blocks **new** `migrate deploy` runs. A Render instance that **already passed** `migrate deploy` on an earlier boot keeps a long-lived Node process; it does **not** re-run the start script until a **deploy or restart**. Cloud Run **always** runs the entrypoint (including `migrate deploy`) on each new revision instance, so a failed migration row prevents the container from reaching `/health`.

If Render is restarted after the failure was recorded, its start path should hit the same P3009 unless something else changed.

## Read-only diagnosis (recommended)

Workflow: [`.github/workflows/db-migrate-diagnose.yml`](../../.github/workflows/db-migrate-diagnose.yml) — **workflow_dispatch** only.

1. Authenticates with the same WIF deploy service account as Cloud Run deploy.
2. Reads `DATABASE_URL` via `gcloud secrets versions access latest --secret=DATABASE_URL` (no GitHub `DATABASE_URL` secret).
3. Masks the DSN in logs; never echoes it.
4. Runs [`scripts/gcp/db-migrate-diagnose.sh`](../../scripts/gcp/db-migrate-diagnose.sh): `prisma migrate status`, `_prisma_migrations` listing, and SQL checks for objects from `20261019120000_exhibition_catalog`.

**IAM note:** Listing secret versions needs `roles/secretmanager.viewer` (or broader). **`gcloud secrets versions access` needs `roles/secretmanager.secretAccessor`** on the `DATABASE_URL` secret (or project). Bootstrap grants **secretAccessor** to the **runtime** SA, not necessarily the **deploy** SA. If the diagnose job fails with permission denied on `access`, grant the deploy SA `secretAccessor` on `DATABASE_URL` (this repo does not change IAM).

## Proposed fixes (operator only — do not run from this workflow)

Interpret the diagnose output, then choose **one** path:

### A) Schema matches migration SQL (enum + columns + indexes present)

The migration likely applied but Prisma never recorded success.

```bash
pnpm exec prisma migrate resolve --applied 20261019120000_exhibition_catalog \
  --schema=apps/api-server/prisma/schema.prisma
```

Then verify with `prisma migrate status` and redeploy Cloud Run.

### B) Artifacts missing or clearly partial

Mark the failed attempt rolled back, repair drift manually if needed, then re-apply:

```bash
pnpm exec prisma migrate resolve --rolled-back 20261019120000_exhibition_catalog \
  --schema=apps/api-server/prisma/schema.prisma
# Fix any half-applied objects (DROP/ALTER) per logs_preview if required
pnpm exec prisma migrate deploy --schema=apps/api-server/prisma/schema.prisma
```

Use migration `logs_preview` and PostgreSQL catalogs to see what failed mid-flight.

## Longer-term: migrations vs app startup

Running `migrate deploy` in the **API container entrypoint** couples schema changes to every scale-out and blocks health checks on P3009. Alternatives (proposal only):

1. **CI job** (or Cloud Run Job) that runs `migrate deploy` once per release, then deploy app image **without** migrate in entrypoint.
2. Keep migrate-at-start for small demos but accept that DB hygiene is on the critical path for every new instance.

Until the failed row is resolved, Cloud Run will not pass startup regardless of strategy.

## Related

- [GCP Cloud Run deploy](gcp-cloud-run.md)
- Deploy workflow: [`.github/workflows/deploy-api-cloud-run.yml`](../../.github/workflows/deploy-api-cloud-run.yml)