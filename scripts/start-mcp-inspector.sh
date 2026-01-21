#!/bin/bash

# Start MCP Inspector script
# This script launches the MCP Inspector in the background

# Check if npx is available
if ! command -v npx &> /dev/null; then
    echo "❌ npx not found. Please install Node.js and npm."
    exit 1
fi

# Set the MCP server URL
MCP_URL="http://localhost:5008/mcp"

echo "🔍 Starting MCP Inspector..."
echo "📍 MCP Server URL: $MCP_URL"
echo "📍 Inspector URL: http://localhost:6274"
echo ""
echo "Press Ctrl+C to stop the inspector"
echo ""

# Start the MCP Inspector
npx @modelcontextprotocol/inspector@latest \
  --transport http \
  --server-url "$MCP_URL" \
  --port 6274
