#!/usr/bin/env bash
# Idempotent one-time GCP setup for Nest api-server → Cloud Run (WIF, no JSON keys).
# Operator must be logged in: gcloud auth login
# Does not print or store secret values — only creates Secret Manager containers.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

# --- Tess project defaults (override with env) ---
export GCP_PROJECT_ID="${GCP_PROJECT_ID:-project-824af7c0-03b4-49d8-8d8}"
export GCP_PROJECT_NUMBER="${GCP_PROJECT_NUMBER:-1044756887321}"
export GCP_REGION="${GCP_REGION:-asia-east1}"
export BUDGET_BILLING_ACCOUNT_ID="${BUDGET_BILLING_ACCOUNT_ID:-01412D-74279A-773CB8}"
export GITHUB_REPOSITORY="${GITHUB_REPOSITORY:-tessOu56/nx-playground}"

AR_REPO="${GCP_ARTIFACT_REPO:-nx-playground}"
CLOUD_RUN_SERVICE="${GCP_CLOUD_RUN_SERVICE:-nx-event-stack-nest}"
WIF_POOL_ID="${GCP_WIF_POOL_ID:-github}"
WIF_PROVIDER_ID="${GCP_WIF_PROVIDER_ID:-github-actions}"
DEPLOY_SA_NAME="${GCP_DEPLOY_SA_NAME:-github-cloud-run-deploy}"
RUNTIME_SA_NAME="${GCP_RUNTIME_SA_NAME:-nx-event-stack-api}"

DEPLOY_SA_EMAIL="${DEPLOY_SA_NAME}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
RUNTIME_SA_EMAIL="${RUNTIME_SA_NAME}@${GCP_PROJECT_ID}.iam.gserviceaccount.com"
WIF_PROVIDER_RESOURCE="projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL_ID}/providers/${WIF_PROVIDER_ID}"

log() { printf '==> %s\n' "$*"; }

ensure_apis() {
  log "Enable required APIs"
  gcloud services enable \
    artifactregistry.googleapis.com \
    billingbudgets.googleapis.com \
    cloudfunctions.googleapis.com \
    eventarc.googleapis.com \
    iam.googleapis.com \
    iamcredentials.googleapis.com \
    pubsub.googleapis.com \
    run.googleapis.com \
    secretmanager.googleapis.com \
    sts.googleapis.com \
    --project="$GCP_PROJECT_ID"
}

ensure_ar_repo() {
  log "Artifact Registry (${GCP_REGION}/${AR_REPO})"
  if gcloud artifacts repositories describe "$AR_REPO" \
    --location="$GCP_REGION" --project="$GCP_PROJECT_ID" &>/dev/null; then
    echo "  already exists"
  else
    gcloud artifacts repositories create "$AR_REPO" \
      --repository-format=docker \
      --location="$GCP_REGION" \
      --project="$GCP_PROJECT_ID" \
      --description="nx-playground containers"
  fi
}

ensure_service_account() {
  local name="$1" display="$2"
  if gcloud iam service-accounts describe "${name}@${GCP_PROJECT_ID}.iam.gserviceaccount.com" \
    --project="$GCP_PROJECT_ID" &>/dev/null; then
    echo "  SA ${name}: already exists"
  else
    gcloud iam service-accounts create "$name" \
      --project="$GCP_PROJECT_ID" \
      --display-name="$display"
    echo "  SA ${name}: created"
  fi
}

bind_project_role() {
  local member="$1" role="$2"
  gcloud projects add-iam-policy-binding "$GCP_PROJECT_ID" \
    --member="$member" \
    --role="$role" \
    --quiet >/dev/null
}

ensure_deploy_sa() {
  log "Deploy service account (${DEPLOY_SA_NAME})"
  ensure_service_account "$DEPLOY_SA_NAME" "GitHub Actions Cloud Run deploy"
  bind_project_role "serviceAccount:${DEPLOY_SA_EMAIL}" "roles/run.admin"
  bind_project_role "serviceAccount:${DEPLOY_SA_EMAIL}" "roles/artifactregistry.writer"
  bind_project_role "serviceAccount:${DEPLOY_SA_EMAIL}" "roles/iam.serviceAccountUser"
}

ensure_runtime_sa() {
  log "Cloud Run runtime service account (${RUNTIME_SA_NAME})"
  ensure_service_account "$RUNTIME_SA_NAME" "Nest event-stack API runtime"
  bind_project_role "serviceAccount:${RUNTIME_SA_EMAIL}" "roles/secretmanager.secretAccessor"
  gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA_EMAIL" \
    --project="$GCP_PROJECT_ID" \
    --member="serviceAccount:${DEPLOY_SA_EMAIL}" \
    --role="roles/iam.serviceAccountUser" \
    --quiet >/dev/null
}

ensure_wif() {
  log "Workload Identity Federation (GitHub → ${DEPLOY_SA_NAME})"
  if ! gcloud iam workload-identity-pools describe "$WIF_POOL_ID" \
    --project="$GCP_PROJECT_ID" --location=global &>/dev/null; then
    gcloud iam workload-identity-pools create "$WIF_POOL_ID" \
      --project="$GCP_PROJECT_ID" \
      --location=global \
      --display-name="GitHub Actions"
  fi
  local wif_mapping="google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner"
  local wif_condition="assertion.repository=='${GITHUB_REPOSITORY}'"
  if ! gcloud iam workload-identity-pools providers describe "$WIF_PROVIDER_ID" \
    --project="$GCP_PROJECT_ID" \
    --location=global \
    --workload-identity-pool="$WIF_POOL_ID" &>/dev/null; then
    gcloud iam workload-identity-pools providers create-oidc "$WIF_PROVIDER_ID" \
      --project="$GCP_PROJECT_ID" \
      --location=global \
      --workload-identity-pool="$WIF_POOL_ID" \
      --display-name="GitHub" \
      --attribute-mapping="$wif_mapping" \
      --attribute-condition="$wif_condition" \
      --issuer-uri="https://token.actions.githubusercontent.com"
  else
    gcloud iam workload-identity-pools providers update-oidc "$WIF_PROVIDER_ID" \
      --project="$GCP_PROJECT_ID" \
      --location=global \
      --workload-identity-pool="$WIF_POOL_ID" \
      --attribute-mapping="$wif_mapping" \
      --attribute-condition="$wif_condition" \
      --quiet >/dev/null
  fi
  gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA_EMAIL" \
    --project="$GCP_PROJECT_ID" \
    --role="roles/iam.workloadIdentityUser" \
    --member="principalSet://iam.googleapis.com/projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL_ID}/attribute.repository/${GITHUB_REPOSITORY}" \
    --quiet >/dev/null
}

ensure_secret_container() {
  local name="$1"
  if gcloud secrets describe "$name" --project="$GCP_PROJECT_ID" &>/dev/null; then
    echo "  secret ${name}: exists"
  else
    gcloud secrets create "$name" \
      --project="$GCP_PROJECT_ID" \
      --replication-policy=automatic
    echo "  secret ${name}: created (add a version manually)"
  fi
}

ensure_app_secrets() {
  log "Secret Manager containers"
  ensure_secret_container DATABASE_URL
  local optional_api=(
    ADMIN_API_TOKEN
    AUTH_JWKS_URL
    AUTH_JWT_ISSUER
    BETTER_AUTH_URL
  )
  for s in "${optional_api[@]}"; do
    ensure_secret_container "$s"
  done
  ensure_secret_container GITHUB_BUDGET_PAT
  cat <<EOF

  Required for Cloud Run deploy: add a version to DATABASE_URL (Neon DSN).
  Optional API secrets: CI mounts ADMIN_API_TOKEN, AUTH_JWKS_URL, AUTH_JWT_ISSUER,
  BETTER_AUTH_URL only when a version exists; otherwise use GitHub repo variables
  (see docs/deploy/gcp-cloud-run.md).
  GITHUB_BUDGET_PAT: budget kill switch only (not mounted on the API service).

EOF
}

ensure_budget_killswitch() {
  if [[ "${SKIP_BUDGET_KILLSWITCH:-}" == "1" ]]; then
    log "Skipping budget kill switch (SKIP_BUDGET_KILLSWITCH=1)"
    return
  fi
  if [[ -z "${BUDGET_NOTIFICATION_EMAIL:-}" ]]; then
    echo "BUDGET_NOTIFICATION_EMAIL unset — skipping budget kill switch."
    echo "Re-run with BUDGET_NOTIFICATION_EMAIL=you@example.com to install it."
    return
  fi
  log "Budget kill switch (\$5/month)"
  export GCP_CLOUD_RUN_SERVICE="$CLOUD_RUN_SERVICE"
  bash "${ROOT}/scripts/gcp/setup-budget-killswitch.sh"
  echo "Add email alert on the budget in Console → Billing → Budgets → ${BUDGET_NOTIFICATION_EMAIL}"
}

main() {
  gcloud config set project "$GCP_PROJECT_ID" >/dev/null
  log "Project ${GCP_PROJECT_ID} (number ${GCP_PROJECT_NUMBER}), region ${GCP_REGION}"

  ensure_apis
  ensure_ar_repo
  ensure_deploy_sa
  ensure_runtime_sa
  ensure_wif
  ensure_app_secrets
  ensure_budget_killswitch

  CORS_DEFAULT='https://nx-event-portal.vercel.app,http://localhost:3000,http://localhost:3002,http://localhost:3004'

  cat <<EOF

================================================================================
GCP bootstrap complete. Set GitHub repository **Variables** (Settings → Secrets and variables → Actions → Variables):

  GCP_PROJECT_ID=${GCP_PROJECT_ID}
  GCP_PROJECT_NUMBER=${GCP_PROJECT_NUMBER}
  GCP_REGION=${GCP_REGION}
  GCP_WIF_PROVIDER=${WIF_PROVIDER_RESOURCE}
  GCP_DEPLOY_SERVICE_ACCOUNT=${DEPLOY_SA_EMAIL}
  GCP_RUNTIME_SERVICE_ACCOUNT=${RUNTIME_SA_EMAIL}
  GCP_ARTIFACT_REPO=${AR_REPO}
  GCP_CLOUD_RUN_SERVICE=${CLOUD_RUN_SERVICE}
  GCP_CORS_ORIGIN=${CORS_DEFAULT}

Optional overrides: change GCP_CORS_ORIGIN or service names before first deploy.

After secret versions exist, push to main (or run workflow "Deploy event-stack API (Cloud Run)").
Point frontends: NEXT_PUBLIC_API_BASE_URL, VITE_API_BASE_URL, EVENT_STACK_NEST_URL → https://<cloud-run-url>/api
See docs/deploy/gcp-cloud-run.md

================================================================================
EOF
}

main "$@"