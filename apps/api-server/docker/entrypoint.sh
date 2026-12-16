#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is empty. Wire Secret Manager on Cloud Run, then redeploy." >&2
  exit 1
fi

exec node dist/apps/api-server/main.js