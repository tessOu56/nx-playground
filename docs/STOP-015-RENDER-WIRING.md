# STOP-015 — Render wiring (archived)

**Render `nx-event-stack-nest` is retired** (service suspended). Production API is **Google Cloud Run**; see [deploy/vercel-cloud-run-cutover.md](deploy/vercel-cloud-run-cutover.md).

Historical Render env pattern (do not use):

- `NEXT_PUBLIC_API_BASE_URL=https://<render-host>.onrender.com/api`
- `EVENT_STACK_NEST_URL=https://<render-host>.onrender.com/api`

Use the Cloud Run URL from `gcloud run services describe` instead.