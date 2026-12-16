#!/usr/bin/env bash
# One-time budget + Pub/Sub + kill-switch function for Nest Cloud Run API.
# Requires: gcloud, billing account id, project editor (or tailored roles).
set -euo pipefail

: "${GCP_PROJECT_ID:=project-824af7c0-03b4-49d8-8d8}"
: "${GCP_REGION:=asia-east1}"
: "${GCP_CLOUD_RUN_SERVICE:=nx-event-stack-nest}"
: "${BUDGET_BILLING_ACCOUNT_ID:=01412D-74279A-773CB8}"
: "${BUDGET_NOTIFICATION_EMAIL:?Set BUDGET_NOTIFICATION_EMAIL (or use SKIP_BUDGET_KILLSWITCH=1)}"

TOPIC="nx-budget-alerts"
FUNCTION="nx-budget-killswitch"
SA_EMAIL="budget-killswitch@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
RUNTIME_SA="budget-killswitch-runtime@${GCP_PROJECT_ID}.iam.gserviceaccount.com"

gcloud config set project "$GCP_PROJECT_ID"

gcloud services enable \
  billingbudgets.googleapis.com \
  cloudfunctions.googleapis.com \
  eventarc.googleapis.com \
  pubsub.googleapis.com \
  run.googleapis.com \
  secretmanager.googleapis.com

if ! gcloud iam service-accounts describe "$SA_EMAIL" &>/dev/null; then
  gcloud iam service-accounts create budget-killswitch \
    --display-name="Budget kill switch deployer"
fi
if ! gcloud iam service-accounts describe "$RUNTIME_SA" &>/dev/null; then
  gcloud iam service-accounts create budget-killswitch-runtime \
    --display-name="Budget kill switch runtime"
fi

gcloud projects add-iam-policy-binding "$GCP_PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/run.admin" \
  --quiet

gcloud pubsub topics create "$TOPIC" 2>/dev/null || true

gcloud billing budgets create \
  --billing-account="$BUDGET_BILLING_ACCOUNT_ID" \
  --display-name="nx-playground-monthly-5usd" \
  --budget-amount=specifiedAmount.currencyCode=USD,specifiedAmount.units=5 \
  --threshold-rule=percent=0.5 \
  --threshold-rule=percent=0.9 \
  --threshold-rule=percent=1.0 \
  --notifications-rule-pubsub-topic="projects/${GCP_PROJECT_ID}/topics/${TOPIC}" \
  --notifications-rule-monitoring-notification-channels="" \
  --filter-projects="projects/${GCP_PROJECT_ID}" 2>/dev/null || \
  echo "Budget may already exist; adjust in Cloud Console if needed."

echo "Configure email on the budget in Console → Billing → Budgets (linked to ${BUDGET_NOTIFICATION_EMAIL})."

gcloud secrets describe GITHUB_BUDGET_PAT --project="$GCP_PROJECT_ID" &>/dev/null || \
  echo "Create secret GITHUB_BUDGET_PAT (fine-grained PAT, issues:write on nx-playground)."

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "${ROOT}/infra/gcp/budget-killswitch/function"
npm install --omit=dev

gcloud functions deploy "$FUNCTION" \
  --gen2 \
  --region="$GCP_REGION" \
  --runtime=nodejs20 \
  --source=. \
  --entry-point=budgetKillSwitch \
  --trigger-topic="$TOPIC" \
  --service-account="$RUNTIME_SA" \
  --set-env-vars="GCP_PROJECT_ID=${GCP_PROJECT_ID},GCP_REGION=${GCP_REGION},GCP_CLOUD_RUN_SERVICE=${GCP_CLOUD_RUN_SERVICE},GITHUB_REPOSITORY=${GITHUB_REPOSITORY:-tessOu56/nx-playground}" \
  --set-secrets="GITHUB_BUDGET_PAT=GITHUB_BUDGET_PAT:latest"

echo "Budget kill switch deployed. Pub/Sub topic: ${TOPIC}"