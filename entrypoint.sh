#!/bin/bash
set -euo pipefail

: "${NP_LOG_LEVEL:=INFO}"
export NP_LOG_LEVEL

TMP_FILE="/tmp/mcp.json.replaced"
envsubst < /mcp/mcp.json > "$TMP_FILE"
mv "$TMP_FILE" /mcp/mcp.json

cd /usr/src/app
exec node build/index.js
