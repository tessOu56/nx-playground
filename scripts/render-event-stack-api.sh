#!/usr/bin/env bash
# RETIRED: Nest event-stack API moved to Google Cloud Run (see docs/deploy/gcp-cloud-run.md).
# Render must stay suspended so the legacy Neon DSN is never migrated against the new baseline.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

cmd="${1:-}"
case "$cmd" in
  build)
    echo 'Render nx-event-stack-nest is retired. Deploy via .github/workflows/deploy-api-cloud-run.yml' >&2
    exit 1
    ;;
  start)
    echo 'Render nx-event-stack-nest is retired — do not run prisma migrate or start Nest here.' >&2
    exit 1
    ;;
  *)
    echo "Usage: $0 build|start (retired — use Cloud Run)" >&2
    exit 2
    ;;
esac