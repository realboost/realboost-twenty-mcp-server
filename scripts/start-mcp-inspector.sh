#!/bin/bash
set -e

# Kill existing Inspector processes
lsof -ti:6274 | xargs kill 2>/dev/null || true
lsof -ti:6277 | xargs kill 2>/dev/null || true

echo "Starting MCP Inspector..."

# Create temporary file for capturing output
TMPFILE=$(mktemp)

# Start Inspector in background and capture output
DANGEROUSLY_OMIT_AUTH=true npx @modelcontextprotocol/inspector \
  --transport http \
  --server-url http://localhost:5008/mcp \
  > "$TMPFILE" 2>&1 &

INSPECTOR_PID=$!

# Wait for Inspector to start and output token
echo "Waiting for Inspector to initialize..."
sleep 4

# Extract session token from output
TOKEN=$(grep -o 'Session token: [a-f0-9]*' "$TMPFILE" 2>/dev/null | head -1 | cut -d' ' -f3)

# Build URL with token if available
if [ -n "$TOKEN" ]; then
  echo "Session token found: $TOKEN"
  URL="http://localhost:6274/?MCP_PROXY_AUTH_TOKEN=$TOKEN&transport=streamable-http&url=http://localhost:5008/mcp"
else
  echo "No session token found (auth is disabled)"
  # When auth is disabled, provide a dummy token to satisfy the UI
  DUMMY_TOKEN="disabled"
  URL="http://localhost:6274/?MCP_PROXY_AUTH_TOKEN=$DUMMY_TOKEN&transport=streamable-http&url=http://localhost:5008/mcp"
fi

# Display the captured output for debugging
echo "Inspector output:"
cat "$TMPFILE"
echo ""

# Open browser with configured URL
echo "Opening browser at: $URL"
open "$URL"

# Clean up temp file
rm "$TMPFILE"

echo "MCP Inspector is running (PID: $INSPECTOR_PID)"
echo "UI available at: http://localhost:6274"
echo "Proxy available at: http://localhost:6277"
