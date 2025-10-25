#!/bin/sh
set -euo pipefail

: "${NP_LOG_LEVEL:=INFO}"
export NP_LOG_LEVEL

exec node /mcp/index.js
