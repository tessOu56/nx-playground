#!/usr/bin/env bash
# Read-only Neon / Prisma migration diagnosis (CI or local with DATABASE_URL set).
# Never prints DATABASE_URL. Requires: psql, pnpm, prisma schema deps.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
SCHEMA=apps/api-server/prisma/schema.prisma
BASELINE_MIGRATION='20261216150000_baseline'

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo 'DATABASE_URL is not set (workflow should load from Secret Manager).' >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo 'psql is required (install postgresql-client).' >&2
  exit 1
fi

psql_q() {
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X -q "$@"
}

echo '== prisma migrate status =='
set +e
pnpm exec prisma migrate status --schema="$SCHEMA"
prisma_status=$?
set -e
echo "(exit code: ${prisma_status})"

echo
echo '== _prisma_migrations (all rows, logs truncated) =='
psql_q -c "
SELECT
  migration_name,
  started_at,
  finished_at,
  rolled_back_at,
  applied_steps_count,
  CASE WHEN logs IS NULL THEN NULL ELSE left(logs, 200) END AS logs_preview
FROM \"_prisma_migrations\"
ORDER BY started_at;
"

echo
echo "== Baseline row: ${BASELINE_MIGRATION} =="
psql_q -c "
SELECT migration_name, started_at, finished_at, rolled_back_at
FROM \"_prisma_migrations\"
WHERE migration_name = '${BASELINE_MIGRATION}';
"

echo
echo '== Core tables (public) =='
psql_q -c "
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
"

echo
echo '== events catalog columns (snake_case baseline) =='
expected_columns=(
  region timezone source source_url external_id content_hash tags price_text last_seen_at
  search_document search_tsv
)
cols_csv=$(IFS=,; echo "${expected_columns[*]}")
echo "-- Expected: ${cols_csv}"
psql_q -c "
SELECT column_name, data_type, udt_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'events'
  AND column_name = ANY (ARRAY[$(printf "'%s'," "${expected_columns[@]}" | sed 's/,$//')])
ORDER BY column_name;
"

echo '-- Key indexes on events:'
psql_q -c "
SELECT indexname
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'events'
  AND indexname IN (
    'events_source_external_id_key',
    'events_search_tsv_idx',
    'events_title_trgm_idx'
  )
ORDER BY indexname;
"

echo
echo '== Extensions =='
psql_q -c "SELECT extname FROM pg_extension WHERE extname IN ('vector', 'pg_trgm') ORDER BY extname;"

echo
echo 'See docs/deploy/neon-migration-p3009.md (fresh prod DB + reset workflow).'