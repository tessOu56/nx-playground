#!/usr/bin/env bash
# Read-only Neon / Prisma migration diagnosis (CI or local with DATABASE_URL set).
# Never prints DATABASE_URL. Requires: psql, pnpm, prisma schema deps.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
SCHEMA=apps/api-server/prisma/schema.prisma
FAILED_MIGRATION='20261019120000_exhibition_catalog'

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo 'DATABASE_URL is not set (workflow should load from Secret Manager).' >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo 'psql is required (install postgresql-client).' >&2
  exit 1
fi

# Connect via DATABASE_URL env (masked in CI). Avoid echoing the URL.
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
echo "== _prisma_migrations row: ${FAILED_MIGRATION} =="
psql_q -c "
SELECT
  migration_name,
  started_at,
  finished_at,
  rolled_back_at,
  applied_steps_count,
  CASE WHEN logs IS NULL THEN NULL ELSE left(logs, 500) END AS logs_preview
FROM \"_prisma_migrations\"
WHERE migration_name = '${FAILED_MIGRATION}';
"

echo
echo "== Artifact checks for ${FAILED_MIGRATION} (see migration.sql) =="

echo '-- Expected enum "ExhibitionRegion" (TAIPEI, TOKYO):'
psql_q -c "
SELECT t.typname AS enum_name, e.enumlabel AS label
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
WHERE t.typname = 'ExhibitionRegion'
ORDER BY e.enumsortorder;
" || echo '(query failed — enum may be missing)'

expected_columns=(
  region timezone source sourceUrl externalId contentHash tags priceText lastSeenAt
)
cols_csv=$(IFS=,; echo "${expected_columns[*]}")
echo "-- Expected columns on public.events: ${cols_csv}"
psql_q -c "
SELECT column_name, data_type, udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'events'
  AND column_name = ANY (ARRAY[$(printf "'%s'," "${expected_columns[@]}" | sed 's/,$//')])
ORDER BY column_name;
"

echo '-- Expected indexes on events:'
psql_q -c "
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'events'
  AND indexname IN (
    'events_source_externalId_key',
    'events_region_idx',
    'events_lastSeenAt_idx'
  )
ORDER BY indexname;
"

echo
echo '== Summary hints (operator applies fix manually; this script does not mutate DB) =='
echo "If enum, columns, and indexes above all match migration.sql → likely use:"
echo "  prisma migrate resolve --applied ${FAILED_MIGRATION}"
echo "If artifacts are missing or partial → inspect logs_preview, then likely:"
echo "  prisma migrate resolve --rolled-back ${FAILED_MIGRATION}"
echo '  (repair schema manually if needed) then prisma migrate deploy'
echo 'See docs/deploy/neon-migration-p3009.md'