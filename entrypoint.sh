#!/bin/bash
set -euo pipefail

# Default log level if not provided
if [[ -z "${NP_LOG_LEVEL:-}" ]]; then
    export NP_LOG_LEVEL="INFO"
fi

# Safely substitute environment variables into a temporary file
# and replace the original config atomically.
TMP_FILE="/tmp/mcp.json.replaced"
envsubst < /mcp/mcp.json > "$TMP_FILE"
mv "$TMP_FILE" /mcp/mcp.json

# Run the MCP Server
cd /usr/src/app
exec node build/index.js
