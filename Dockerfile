FROM node:lts-alpine

RUN apk add --no-cache bash curl envsubst ca-certificates && \
    update-ca-certificates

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
