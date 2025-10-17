#!/bin/bash

if [[ "$NP_LOG_LEVEL" == "" ]]; then
	export NP_LOG_LEVEL="INFO"
fi

cat /mcp/mcp.json | envsubst > /mcp/mcp.json.replaced

# Check if np-agent exists before trying to run it
if [ -f "/usr/local/bin/np-agent" ]; then
    echo "Starting with np-agent..."
    /usr/local/bin/np-agent --tags="$NP_AGENT_TAGS" \
        --apikey=$NP_API_KEY \
        --runtime=host \
        --command-executor-env="NP_API_KEY='$NP_API_KEY'" \
        --command-executor-mcp-config=/mcp/mcp.json.replaced
elif [ -f "/root/.local/bin/np-agent" ]; then
    echo "Starting with np-agent from ~/.local/bin..."
    /root/.local/bin/np-agent --tags="$NP_AGENT_TAGS" \
        --apikey=$NP_API_KEY \
        --runtime=host \
        --command-executor-env="NP_API_KEY='$NP_API_KEY'" \
        --command-executor-mcp-config=/mcp/mcp.json.replaced
else
    echo "np-agent not found, starting Node.js app directly..."
    cd /usr/src/app
    node build/index.js
fi
