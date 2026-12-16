#!/usr/bin/env bash
# Build Cloud Run --set-env-vars and --set-secrets for api-server deploy.
# Source after exporting: GCP_PROJECT_ID, CORS_ORIGIN, and optional plain AUTH_* / EVENT_STACK_CMS_DEV_AUTH.
# Required secret: DATABASE_URL (must have a Secret Manager version).
# Optional secrets: mounted only when an ENABLED version exists (same env name).
set -euo pipefail

: "${GCP_PROJECT_ID:?GCP_PROJECT_ID required}"
: "${CORS_ORIGIN:?CORS_ORIGIN required}"

has_secret_version() {
  local name="$1"
  gcloud secrets versions list "$name" \
    --project="$GCP_PROJECT_ID" \
    --filter="state=ENABLED" \
    --limit=1 \
    --format='value(name)' 2>/dev/null | grep -q .
}

OPTIONAL_SECRET_KEYS=(
  ADMIN_API_TOKEN
  AUTH_JWKS_URL
  AUTH_JWT_ISSUER
  BETTER_AUTH_URL
)

mounted_keys=()
secret_parts=("DATABASE_URL=DATABASE_URL:latest")

if ! has_secret_version DATABASE_URL; then
  echo "ERROR: Secret DATABASE_URL has no ENABLED version in project ${GCP_PROJECT_ID}" >&2
  exit 1
fi

for key in "${OPTIONAL_SECRET_KEYS[@]}"; do
  if has_secret_version "$key"; then
    secret_parts+=("${key}=${key}:latest")
    mounted_keys+=("$key")
  fi
done

is_mounted() {
  local want="$1"
  local m
  for m in "${mounted_keys[@]}"; do
    if [[ "$m" == "$want" ]]; then
      return 0
    fi
  done
  return 1
}

env_parts=(
  "NODE_ENV=production"
  "AUTH_JWT_AUDIENCE=${AUTH_JWT_AUDIENCE:-event-stack-api}"
  "CORS_ORIGIN=${CORS_ORIGIN}"
)

append_plain_env() {
  local key="$1"
  if is_mounted "$key"; then
    return
  fi
  # Indirect expansion for optional operator / GitHub vars
  local val="${!key:-}"
  if [[ -n "$val" ]]; then
    env_parts+=("${key}=${val}")
  fi
}

for plain_key in AUTH_JWT_ISSUER AUTH_JWKS_URL BETTER_AUTH_URL EVENT_STACK_CMS_DEV_AUTH; do
  append_plain_env "$plain_key"
done

# gcloud --set-env-vars uses commas between keys; CORS_ORIGIN values contain commas.
# https://cloud.google.com/sdk/gcloud/reference/topic/escaping
format_gcloud_dict_arg() {
  local delim="$1"
  shift
  local -a pairs=("$@")
  local out="^${delim}^"
  local i pair
  for i in "${!pairs[@]}"; do
    pair="${pairs[$i]}"
    if (( i > 0 )); then
      out+="${delim}"
    fi
    out+="${pair}"
  done
  printf '%s' "$out"
}

CLOUD_RUN_SECRETS="$(IFS=,; echo "${secret_parts[*]}")"
CLOUD_RUN_ENV_VARS="$(format_gcloud_dict_arg '@' "${env_parts[@]}")"
CLOUD_RUN_ENV_VAR_NAMES="$(printf '%s\n' "${env_parts[@]%%=*}" | paste -sd, -)"

export CLOUD_RUN_SECRETS CLOUD_RUN_ENV_VARS CLOUD_RUN_ENV_VAR_NAMES