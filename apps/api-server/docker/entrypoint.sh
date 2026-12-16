#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is empty. Wire Secret Manager on Cloud Run, then redeploy." >&2
  exit 1
fi

npx prisma migrate deploy --schema=apps/api-server/prisma/schema.prisma
exec node dist/apps/api-server/main.js