#!/usr/bin/env bash
# Neon prod reset + baseline migrate + demo seed (ep-broad-moon only).
# Never prints DATABASE_URL.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
SCHEMA=apps/api-server/prisma/schema.prisma
REQUIRED_HOST_SUBSTRING='ep-broad-moon-awmq3y5u'
RESET_CONFIRM='RESET ep-broad-moon'

MODE="${DB_RESET_MODE:-dry-run}"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo 'DATABASE_URL is not set.' >&2
  exit 1
fi

if ! command -v psql >/dev/null 2>&1; then
  echo 'psql is required.' >&2
  exit 1
fi

psql_q() {
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -X "$@"
}

assert_prod_host() {
  local host
  host="$(node -e '
    const u = new URL(process.env.DATABASE_URL);
    process.stdout.write(u.hostname);
  ')"
  if [[ "$host" != *"$REQUIRED_HOST_SUBSTRING"* ]]; then
    echo "Refusing: DATABASE_URL host must contain ${REQUIRED_HOST_SUBSTRING} (got ${host})." >&2
    exit 1
  fi
  echo "Target host ok: ${host}"
}

inventory() {
  echo '== schemas =='
  psql_q -c "
    SELECT schema_name
    FROM information_schema.schemata
    WHERE schema_name NOT IN ('pg_catalog', 'information_schema')
    ORDER BY 1;
  "

  echo
  echo '== tables (user schemas) with row estimates =='
  psql_q -c "
    SELECT
      schemaname AS schema,
      relname AS table_name,
      n_live_tup::bigint AS row_estimate
    FROM pg_stat_user_tables
    ORDER BY schemaname, relname;
  "

  echo
  echo '== _prisma_migrations =='
  psql_q -c "
    SELECT migration_name, finished_at IS NOT NULL AS finished
    FROM \"_prisma_migrations\"
    ORDER BY started_at;
  " 2>/dev/null || echo '(no _prisma_migrations table)'

  echo
  echo '== extensions =='
  psql_q -c "
    SELECT extname FROM pg_extension
    WHERE extname IN ('vector', 'pg_trgm')
    ORDER BY 1;
  "
}

drop_public_schema() {
  psql_q <<'SQL'
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO public;
SQL
  echo 'public schema recreated (empty).'
}

run_reset() {
  if [[ "${DB_RESET_CONFIRM:-}" != "$RESET_CONFIRM" ]]; then
    echo "Refusing reset: set confirm input to exactly: ${RESET_CONFIRM}" >&2
    exit 1
  fi
  assert_prod_host
  echo '== RESET: drop public schema =='
  drop_public_schema
  echo '== migrate deploy =='
  pnpm exec prisma generate --schema="$SCHEMA"
  pnpm exec prisma migrate deploy --schema="$SCHEMA"
  echo '== seed (prod demo) =='
  SEED_MODE=prod-demo node apps/api-server/prisma/seed.cjs
  echo '== post-seed inventory =='
  inventory
}

case "$MODE" in
  dry-run)
    echo '== dry-run (read-only inventory) =='
    inventory
    ;;
  reset)
    run_reset
    ;;
  *)
    echo "Unknown DB_RESET_MODE=${MODE} (use dry-run or reset)" >&2
    exit 2
    ;;
esac