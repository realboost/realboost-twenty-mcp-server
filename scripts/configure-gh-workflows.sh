#!/usr/bin/env bash
set -euo pipefail

# Configure GitHub Actions repo variables and secrets for EY Fabric workflows
# - Uses GitHub CLI (gh)
# - Can read values from a .env file
# - Checks if items already exist; skips unless --force is provided
# - Supports --dry-run to preview changes
#
# Usage examples:
#   scripts/configure-gh-workflows.sh
#   scripts/configure-gh-workflows.sh --repo yourorg/yourrepo --env-file .env.ci
#   scripts/configure-gh-workflows.sh --force
#   scripts/configure-gh-workflows.sh --dry-run
#
# Requirements:
#   - gh CLI installed and authenticated: gh auth status
#   - Sufficient permissions to set repo variables and secrets

REPO=""
ENV_FILE=""
DRY_RUN=false
FORCE=false
HOST=""

log() { echo "[configure-gh] $*"; }
err() { echo "[configure-gh][ERROR] $*" >&2; }

die() { err "$*"; exit 1; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found: $1"
}

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --repo)
        REPO="$2"; shift 2;;
      --env-file)
        ENV_FILE="$2"; shift 2;;
      --dry-run)
        DRY_RUN=true; shift;;
      --force)
        FORCE=true; shift;;
      -h|--help)
        grep -E '^#' "$0" | sed 's/^# \{0,1\}//'; exit 0;;
      *)
        err "Unknown argument: $1"; exit 1;;
    esac
  done
}

# Load .env with KEY=VALUE lines (no export needed)
load_env_file() {
  local file="$1"
  [[ -z "$file" ]] && return 0
  [[ -f "$file" ]] || die ".env file not found: $file"
  log "Loading environment from $file"
  # shellcheck disable=SC2163
  while IFS='=' read -r key value; do
    # Skip comments and empty lines
    [[ -z "$key" || "$key" =~ ^# ]] && continue
    # Trim spaces
    key="$(echo "$key" | sed 's/^ *//;s/ *$//')"
    value="$(echo "$value" | sed 's/^ *//;s/ *$//')"
    # Skip GH_TOKEN to avoid interfering with gh CLI authentication
    # (GH_TOKEN will still be set as a secret, just not exported as env var)
    [[ "$key" == "GH_TOKEN" ]] && continue
    export "$key"="$value"
  done < <(grep -v '^#' "$file" | sed '/^$/d')
}

# Try to detect repo and host from GH CLI or git remote (supports GH Enterprise)
detect_repo() {
  if [[ -n "$REPO" && -n "$HOST" ]]; then return 0; fi

  # Prefer gh to resolve nameWithOwner
  if gh repo view --json nameWithOwner >/dev/null 2>&1; then
    local nwo
    nwo=$(gh repo view --json nameWithOwner --jq .nameWithOwner 2>/dev/null || true)
    if [[ -n "$nwo" ]]; then
      REPO="$nwo"
    fi
  fi

  # Parse git remote origin URL generically to get repo AND host
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    local url
    url=$(git remote get-url origin 2>/dev/null || true)
    if [[ -n "$url" ]]; then
      # Strip trailing .git if present
      url="${url%.git}"
      # SSH format: git@host:owner/repo
      if [[ "$url" =~ ^git@([^:]+):(.+)$ ]]; then
        HOST="${BASH_REMATCH[1]}"
        [[ -z "$REPO" ]] && REPO="${BASH_REMATCH[2]}"
      # HTTPS format: https://host/owner/repo
      elif [[ "$url" =~ ^https?://([^/]+)/(.+)$ ]]; then
        HOST="${BASH_REMATCH[1]}"
        [[ -z "$REPO" ]] && REPO="${BASH_REMATCH[2]}"
      fi
    fi
  fi

  # Default host if still empty
  if [[ -z "$HOST" ]]; then
    HOST="github.com"
  fi

  [[ -n "$REPO" ]] || die "Could not detect repository. Use --repo owner/name."
}

# Normalize SSH alias hostnames to actual GitHub hosts
# E.g., github.com-work -> github.com
normalize_host() {
  local host="$1"
  # Try to resolve from SSH config
  if command -v ssh >/dev/null 2>&1; then
    local resolved
    resolved=$(ssh -G "$host" 2>/dev/null | grep -E '^hostname ' | awk '{print $2}' || true)
    if [[ -n "$resolved" ]]; then
      echo "$resolved"
      return 0
    fi
  fi
  # Fallback: normalize common patterns like github.com-work, github.com-personal, etc.
  if [[ "$host" =~ ^github\.com- ]]; then
    echo "github.com"
    return 0
  fi
  echo "$host"
}

# Ensure gh is available and authenticated
ensure_gh() {
  require_cmd gh
  if ! gh auth status >/dev/null 2>&1; then
    die "GitHub CLI is not authenticated. Run: gh auth login"
  fi
}

# Cache lists to speed lookups
EXISTING_VARS=()
EXISTING_SECRETS=()

fetch_existing() {
  local out
  if ! out=$(gh variable list --repo "$REPO" --json name --jq '.[].name' 2>/dev/null); then
    err "failed to get variables: HTTP error from host '${GH_HOST:-$HOST}' for repo '$REPO'"
    err "Tip: ensure you are authenticated for this host: gh auth login --hostname '${GH_HOST:-$HOST}'"
    die "failed to get variables"
  fi
  # shellcheck disable=SC2207
  EXISTING_VARS=($(printf "%s\n" "$out"))

  if ! out=$(gh secret list --repo "$REPO" --json name --jq '.[].name' 2>/dev/null); then
    err "failed to get secrets: HTTP error from host '${GH_HOST:-$HOST}' for repo '$REPO'"
    err "Tip: ensure you are authenticated for this host: gh auth login --hostname '${GH_HOST:-$HOST}'"
    die "failed to get secrets"
  fi
  # shellcheck disable=SC2207
  EXISTING_SECRETS=($(printf "%s\n" "$out"))
}

has_var() {
  local name="$1"
  # Handle empty array case for bash 3.2 compatibility with set -u
  if [[ ${#EXISTING_VARS[@]} -eq 0 ]]; then
    return 1
  fi
  for v in "${EXISTING_VARS[@]}"; do [[ "$v" == "$name" ]] && return 0; done
  return 1
}

has_secret() {
  local name="$1"
  # Handle empty array case for bash 3.2 compatibility with set -u
  if [[ ${#EXISTING_SECRETS[@]} -eq 0 ]]; then
    return 1
  fi
  for s in "${EXISTING_SECRETS[@]}"; do [[ "$s" == "$name" ]] && return 0; done
  return 1
}

set_var() {
  local name="$1"; local value="$2"
  if has_var "$name" && [[ "$FORCE" != true ]]; then
    log "VAR exists, skipping: $name (use --force to overwrite)"
    return 0
  fi
  if [[ "$DRY_RUN" == true ]]; then
    log "[dry-run] gh variable set $name --body *** (length: ${#value})"
  else
    gh variable set "$name" --repo "$REPO" --body "$value" >/dev/null
    log "Set VAR: $name"
  fi
}

set_secret() {
  local name="$1"; local value="$2"
  if has_secret "$name" && [[ "$FORCE" != true ]]; then
    log "SECRET exists, skipping: $name (use --force to overwrite)"
    return 0
  fi
  if [[ "$DRY_RUN" == true ]]; then
    log "[dry-run] gh secret set $name --body *** (length: ${#value})"
  else
    gh secret set "$name" --repo "$REPO" --body "$value" >/dev/null
    log "Set SECRET: $name"
  fi
}

delete_var() {
  local name="$1"
  if [[ "$DRY_RUN" == true ]]; then
    log "[dry-run] gh variable delete $name"
  else
    gh variable delete "$name" --repo "$REPO" >/dev/null 2>&1
    log "Deleted VAR: $name"
  fi
}

delete_secret() {
  local name="$1"
  if [[ "$DRY_RUN" == true ]]; then
    log "[dry-run] gh secret delete $name"
  else
    gh secret delete "$name" --repo "$REPO" >/dev/null 2>&1
    log "Deleted SECRET: $name"
  fi
}

main() {
  parse_args "$@"
  ensure_gh
  detect_repo
  if [[ -z "$ENV_FILE" && -f .env ]]; then ENV_FILE=.env; fi
  [[ -n "$ENV_FILE" ]] && load_env_file "$ENV_FILE"

  # Normalize SSH alias hostnames to actual GitHub hosts
  if [[ -n "$HOST" ]]; then
    HOST=$(normalize_host "$HOST")
  fi

  # Ensure gh uses the correct host (GitHub.com or Enterprise)
  if [[ -n "$HOST" ]]; then export GH_HOST="$HOST"; fi
  log "Target repo: $REPO (host: ${GH_HOST:-github.com})"

  fetch_existing

  # --------------------
  # Repo variables
  # Only set variables that are defined in .env or environment
  # --------------------
  # Using parallel arrays instead of associative arrays for bash 3.2 compatibility
  VAR_NAMES=(
    "NODE_VERSION"
    "SONAR_HOST_URL"
    "FABRIC_APPLICATION_API_URL"
    "FABRIC_APPLICATION_ID"
    "JFROG_DOCKER_REGISTRY_SERVER_NAME_DEV"
    "APM_ID"
    "SPR_ID"
    "PROJECT_PORTFOLIO"
    "JF_USER"
    "TENANT_ID"
    "JFROG_HELM_REPO_DEV"
    "JFROG_GENERIC_REPO_DEV"
    "CHECKMARX_USERNAME"
  )

  for var_name in "${VAR_NAMES[@]}"; do
    # Only set if variable is defined (use indirect expansion check)
    if [[ -n "${!var_name+x}" ]]; then
      set_var "$var_name" "${!var_name}"
    else
      log "Skipping VAR $var_name (not defined in .env or environment)"
    fi
  done

  # --------------------
  # Repo secrets
  # Only set secrets that are defined in .env or environment
  # --------------------
  # Using parallel arrays instead of associative arrays for bash 3.2 compatibility
  SECRET_NAMES=(
    "NULLPLATFORM_API_KEY"
    "SONAR_TOKEN"
    "CHECKMARX_PASSWORD"
    "JF_PASS"
    "PUBLISH_CLIENT_ID"
    "PUBLISH_CLIENT_SECRET"
    "PUBLISH_SCOPE"
    "MEND_ACTION_STS"
    "ARCHER_SPR_API_TOKEN"
    "INFOSEC_CONNECTIONKEY"
    "JFROG_NPM_TOKEN_MFE"
    "JFROG_NPM_TOKEN_MOTIF"
  )

  for secret_name in "${SECRET_NAMES[@]}"; do
    # Only set if variable is defined (use indirect expansion check)
    if [[ -n "${!secret_name+x}" ]]; then
      set_secret "$secret_name" "${!secret_name}"
    else
      log "Skipping SECRET $secret_name (not defined in .env or environment)"
    fi
  done

  # GH_TOKEN is handled specially (not exported as env var to avoid CLI conflicts)
  # but we need to read it directly from the .env file if present
  local has_gh_token=false
  if [[ -n "$ENV_FILE" ]] && grep -q '^GH_TOKEN=' "$ENV_FILE" 2>/dev/null; then
    local gh_token_value
    gh_token_value=$(grep '^GH_TOKEN=' "$ENV_FILE" | cut -d= -f2- | sed 's/^ *//;s/ *$//')
    if [[ -n "$gh_token_value" ]]; then
      set_secret "GH_TOKEN" "$gh_token_value"
      has_gh_token=true
    fi
  elif [[ -n "${GH_TOKEN+x}" ]]; then
    set_secret "GH_TOKEN" "$GH_TOKEN"
    has_gh_token=true
  else
    log "Skipping SECRET GH_TOKEN (not defined in .env or environment)"
  fi

  # --------------------
  # Cleanup: Delete variables/secrets not in .env
  # --------------------
  log "Checking for variables/secrets to clean up..."

  # Delete variables that exist in GitHub but not in .env
  for existing_var in "${EXISTING_VARS[@]}"; do
    # Check if this variable is in our list and is defined in env
    local should_keep=false
    for var_name in "${VAR_NAMES[@]}"; do
      if [[ "$existing_var" == "$var_name" ]] && [[ -n "${!var_name+x}" ]]; then
        should_keep=true
        break
      fi
    done

    if [[ "$should_keep" == false ]]; then
      delete_var "$existing_var"
    fi
  done

  # Delete secrets that exist in GitHub but not in .env
  for existing_secret in "${EXISTING_SECRETS[@]}"; do
    # Check if this secret is in our list and is defined in env, or is GH_TOKEN and was set
    local should_keep=false

    if [[ "$existing_secret" == "GH_TOKEN" ]] && [[ "$has_gh_token" == true ]]; then
      should_keep=true
    else
      for secret_name in "${SECRET_NAMES[@]}"; do
        if [[ "$existing_secret" == "$secret_name" ]] && [[ -n "${!secret_name+x}" ]]; then
          should_keep=true
          break
        fi
      done
    fi

    if [[ "$should_keep" == false ]]; then
      delete_secret "$existing_secret"
    fi
  done

  log "Done. You can re-run with --force to overwrite, or --dry-run to preview."
}

main "$@"
