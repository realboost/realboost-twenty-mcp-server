#!/usr/bin/env bash
set -euo pipefail

# Register the current repo as an application in Null Platform via `np` CLI.
# - Parses namespace_id from a composite string like:
#     organization=1645150498:account=1710883122:namespace=862325401
# - Detects repository_url from the current git remote (normalizes to HTTPS)
# - Invokes: np application create --body '{...}'
#
# Usage:
#   ./register.sh "organization=...:account=...:namespace=..." [--name NAME] [--app-path PATH] [--auto-deploy] [--dry-run]
#   NULL_ACCOUNT can be used instead of the first arg.
#
# Examples:
#   ./register.sh "organization=1645150498:account=1710883122:namespace=862325401"
#   ./register.sh "$NULL_ACCOUNT" --name "Census MCP" --auto-deploy
#
# Requirements:
#   - np CLI installed and authenticated
#   - git available with an origin remote

ACCOUNT_STR="${1-}" # optional; may come from env NULL_ACCOUNT
shift || true 2>/dev/null || true

NAME=""
APP_PATH=""
AUTO_DEPLOY=false
DRY_RUN=false

log() { echo "[register] $*"; }
err() { echo "[register][ERROR] $*" >&2; }
die() { err "$*"; exit 1; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Required command not found: $1"
}

# Parse flags
while [[ $# -gt 0 ]]; do
  case "$1" in
    --name)
      NAME="${2-}"; shift 2 ;;
    --app-path)
      APP_PATH="${2-}"; shift 2 ;;
    --auto-deploy)
      AUTO_DEPLOY=true; shift ;;
    --dry-run)
      DRY_RUN=true; shift ;;
    -h|--help)
      grep -E '^#' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)
      err "Unknown argument: $1"; exit 1 ;;
  esac
done

# Fallback to env if positional not provided
if [[ -z "${ACCOUNT_STR}" ]]; then
  ACCOUNT_STR="${NULL_ACCOUNT-}"
fi
[[ -n "$ACCOUNT_STR" ]] || die "Namespace string is required (arg or NULL_ACCOUNT env)."

# Extract namespace_id (BSD/macOS compatible)
NAMESPACE_ID=$(printf '%s' "$ACCOUNT_STR" | sed -nE 's/.*namespace=([0-9]+).*/\1/p')
[[ -n "$NAMESPACE_ID" ]] || die "Failed to parse namespace_id from: $ACCOUNT_STR"

# Detect repository_url (canonical web URL used by gh browse)
require_cmd git
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  die "Not inside a git repository"
fi
REPOSITORY_URL=""
# Prefer gh CLI to get the exact website URL
if command -v gh >/dev/null 2>&1; then
  if gh repo view --json url >/dev/null 2>&1; then
    REPOSITORY_URL="$(gh repo view --json url --jq .url 2>/dev/null || true)"
  fi
fi
if [[ -z "$REPOSITORY_URL" ]]; then
  REMOTE_URL=$(git remote get-url origin 2>/dev/null || true)
  [[ -n "$REMOTE_URL" ]] || die "No git remote named 'origin' found"
  # Normalize to HTTPS URL and resolve SSH alias hosts to actual hostname
  if [[ "$REMOTE_URL" =~ ^git@([^:]+):(.+)$ ]]; then
    HOST="${BASH_REMATCH[1]}"; PATH_PART="${BASH_REMATCH[2]}"
    # Resolve SSH alias to real hostname if possible
    if command -v ssh >/dev/null 2>&1; then
      RESOLVED_HOST=$(ssh -G "$HOST" 2>/dev/null | grep -E '^hostname ' | awk '{print $2}' || true)
      if [[ -n "$RESOLVED_HOST" ]]; then HOST="$RESOLVED_HOST"; fi
    fi
    PATH_PART="${PATH_PART%.git}"
    REPOSITORY_URL="https://$HOST/$PATH_PART"
  elif [[ "$REMOTE_URL" =~ ^https?:// ]]; then
    REPOSITORY_URL="${REMOTE_URL%.git}"
  else
    die "Unrecognized git remote URL format: $REMOTE_URL"
  fi
fi

# Default NAME to repo name if not provided
if [[ -z "$NAME" ]]; then
  NAME="$(basename "$REPOSITORY_URL")"
  # strip typical prefixes like ey-ai- if desired (not required)
fi

# Build JSON body
APP_PATH_JSON="null"
if [[ -n "$APP_PATH" ]]; then
  # escape quotes for JSON
  esc=$(printf '%s' "$APP_PATH" | sed 's/\\/\\\\/g; s/\"/\\\"/g')
  APP_PATH_JSON="\"$esc\""
fi

AUTO_DEPLOY_JSON="false"
if [[ "$AUTO_DEPLOY" == true ]]; then
  AUTO_DEPLOY_JSON="true"
fi

# Escape NAME for JSON
NAME_ESC=$(printf '%s' "$NAME" | sed 's/\\/\\\\/g; s/\"/\\\"/g')
# Escape REPOSITORY_URL for JSON
REPO_ESC=$(printf '%s' "$REPOSITORY_URL" | sed 's/\\/\\\\/g; s/\"/\\\"/g')

read -r -d '' BODY <<EOF || true
{
  "name": "$NAME_ESC",
  "namespace_id": $NAMESPACE_ID,
  "repository_url": "$REPO_ESC",
  "repository_app_path": $APP_PATH_JSON,
  "auto_deploy_on_creation": $AUTO_DEPLOY_JSON
}
EOF

require_cmd np

if [[ "$DRY_RUN" == true ]]; then
  log "[dry-run] Would run: np application create --body <json>"
  echo "$BODY"
else
  log "Creating application in namespace_id=$NAMESPACE_ID for repo $REPOSITORY_URL"
  np application create --body "$BODY"
  log "Done."
fi