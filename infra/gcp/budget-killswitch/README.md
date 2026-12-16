# GCP budget kill switch ($5/month)

Minimal cost guard for the Nest API on Cloud Run: when monthly spend crosses a **US$5** billing budget threshold, a Pub/Sub-triggered Cloud Function scales the API service to **zero instances** and opens a **GitHub issue**. Email alerts use the budget’s native notification channel.

This does **not** delete Cloud Run, Neon, or Render resources. It stops new API compute until an operator intervenes.

## Flow

```mermaid
flowchart LR
  Billing[Billing budget 100%] --> PubSub[Pub/Sub topic]
  PubSub --> Fn[Cloud Function gen2]
  Fn --> Run[Cloud Run maxScale=0]
  Fn --> GH[GitHub issue]
  Billing --> Email[Email alert]
```

## Why scale-to-zero instead of disabling billing?

Disabling project billing requires `billing.resourceAssociations.delete` and affects **every** GCP service in the project. Setting Cloud Run `maxInstanceCount` to `0` is reversible, scoped to one service, and sufficient to stop runaway serverless spend while Tess investigates.

## Deploy

One-time setup is included in the repo bootstrap (recommended):

```bash
export BUDGET_NOTIFICATION_EMAIL="you@example.com"
bash scripts/gcp/bootstrap.sh
```

Or only the kill switch (defaults: project `project-824af7c0-03b4-49d8-8d8`, billing `01412D-74279A-773CB8`):

```bash
export BUDGET_NOTIFICATION_EMAIL="you@example.com"
bash scripts/gcp/setup-budget-killswitch.sh
```

See [docs/deploy/gcp-cloud-run.md](../../docs/deploy/gcp-cloud-run.md) for full context and variable names.

## Function behavior

`function/index.js`:

1. Parses the budget Pub/Sub JSON (threshold ≥ 100%).
2. Calls Cloud Run v2 `UpdateService` to set `scaling.maxInstanceCount` to `0`.
3. Creates a GitHub issue via REST API using `GITHUB_BUDGET_PAT` from Secret Manager.

Re-enable traffic after review:

```bash
gcloud run services update "$GCP_CLOUD_RUN_SERVICE" \
  --region="$GCP_REGION" \
  --max-instances=2
```