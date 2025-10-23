#!/bin/bash

if [[ "$NP_LOG_LEVEL" == "" ]]; then
	export NP_LOG_LEVEL="INFO"
fi

cat /mcp/mcp.json | envsubst > /mcp/mcp.json.replaced

# Run the MCP Server
cd /usr/src/app
node build/index.js
