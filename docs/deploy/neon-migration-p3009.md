# Neon production DB — fresh baseline (`ep-broad-moon`)

**Decision (2026-12):** Secret Manager `DATABASE_URL` points at Neon host **`ep-broad-moon-awmq3y5u`**. That database is the **new** production catalog. The old Render-era Neon is **retired** (no data copy). Demo data comes from the **reset + seed** workflow (PR B); gaps are fixed as bugs.

Historical P3009 on `20261019120000_exhibition_catalog` is **obsolete** — we replaced **13 incremental migrations** with a single baseline:

| Item | Value |
|------|--------|
| Baseline migration | `20261216150000_baseline` |
| Schema | [`apps/api-server/prisma/schema.prisma`](../../apps/api-server/prisma/schema.prisma) |
| SQL | [`apps/api-server/prisma/migrations/20261216150000_baseline/migration.sql`](../../apps/api-server/prisma/migrations/20261216150000_baseline/migration.sql) |

## Schema tidy (baseline)

- **Removed** legacy `sessions` table (Nest demo auth unused; Better Auth uses `identity_session`).
- **Snake_case** physical columns (`start_date`, `source_url`, …) with Prisma `@map`; API/TS stays camelCase.
- **Kept:** exhibition catalog (`events` + FTS/trgm + `event_embeddings` + `vector`), orders/tickets, forms, `users`, Better Auth identity tables, `portal_kv`, `event_collector` grants.
- **Indexes:** region, status, source+external_id, order/ticket FKs, search GIN/trgm.

Extensions in baseline: **`pg_trgm`**, **`vector`**, plus SQL function `exhibition_search_tokens` and generated `search_document` / `search_tsv` on `events`.

## Where migrations run

| Path | Migrations |
|------|------------|
| **Cloud Run deploy** | [`.github/workflows/deploy-api-cloud-run.yml`](../../.github/workflows/deploy-api-cloud-run.yml) — `prisma migrate deploy` **before** `gcloud run deploy` |
| **Container** | [`apps/api-server/docker/entrypoint.sh`](../../apps/api-server/docker/entrypoint.sh) — **app only** (no migrate) |
| **Render** | **Retired** — [`render.yaml`](../../render.yaml) / [`scripts/render-event-stack-api.sh`](../../scripts/render-event-stack-api.sh) exit 1 |
| **Collectors** | `collect-taipei` / `collect-tokyo` still run `migrate deploy` (same DSN after cutover) |

**Suspend Render** (`nx-event-stack-nest`) in the dashboard before applying baseline to prod. Blueprint `autoDeployTrigger: off` prevents Git auto-deploy; **Manual Deploy** could still run until the service is suspended.

## Read-only diagnosis

[`.github/workflows/db-migrate-diagnose.yml`](../../.github/workflows/db-migrate-diagnose.yml) + [`scripts/gcp/db-migrate-diagnose.sh`](../../scripts/gcp/db-migrate-diagnose.sh) — WIF, DSN from Secret Manager (masked).

**IAM:** `gcloud secrets versions access` needs **`roles/secretmanager.secretAccessor`** on `DATABASE_URL` for the deploy SA (viewer alone is not enough).

## Reset + seed

Workflow: [`.github/workflows/db-reset-seed.yml`](../../.github/workflows/db-reset-seed.yml) (`workflow_dispatch`).

| Input | Meaning |
|-------|---------|
| `mode: dry-run` (default) | List schemas, tables, row estimates, `_prisma_migrations` — read-only |
| `mode: reset` | Requires `confirm` = **`RESET ep-broad-moon`**; DSN host must contain **`ep-broad-moon-awmq3y5u`** |

Reset steps: `DROP SCHEMA public CASCADE` → `CREATE SCHEMA public` → `prisma migrate deploy` → `SEED_MODE=prod-demo` seed ([`apps/api-server/prisma/seed.cjs`](../../apps/api-server/prisma/seed.cjs)).

Then run [**Deploy event-stack API (Cloud Run)**](../../.github/workflows/deploy-api-cloud-run.yml) (`workflow_dispatch`).

## Related

- [GCP Cloud Run](gcp-cloud-run.md)