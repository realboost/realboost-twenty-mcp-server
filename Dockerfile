FROM node:lts-alpine

RUN apk add --no-cache bash curl envsubst ca-certificates && \
    update-ca-certificates

# Install np-agent and ensure it's in the PATH
RUN curl -k https://cli.nullplatform.com/agent/install.sh | bash; \
    sleep 3; \
    if [ -d /root/.local/bin/ ]; then ls -la /root/.local/bin/; fi; \
    if [ -f /root/.local/bin/np-agent ]; then \
        cp /root/.local/bin/np-agent /usr/local/bin/ && \
        chmod +x /usr/local/bin/np-agent && \
        ls -la /usr/local/bin/np-agent && \
        echo "np-agent installed successfully to /usr/local/bin/np-agent"; \
    else \
        echo "np-agent not found, skipping"; \
    fi

WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for build)
RUN npm ci

# Copy TypeScript config and source
COPY tsconfig.json ./
COPY src ./src

# Build TypeScript
RUN npm run build

# Remove devDependencies to reduce image size
RUN npm prune --production

# Create MCP directory and copy config files
RUN mkdir /mcp
ADD ./mcp.json /mcp/mcp.json
ADD ./entrypoint.sh /mcp/entrypoint.sh
RUN chmod +x /mcp/entrypoint.sh

ENTRYPOINT ["/mcp/entrypoint.sh"]
