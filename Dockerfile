FROM node:lts-alpine

RUN apk add --no-cache bash curl envsubst ca-certificates && \
    update-ca-certificates

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --production

RUN mkdir /mcp
ADD ./mcp.json /mcp/mcp.json
ADD ./entrypoint.sh /mcp/entrypoint.sh
RUN chmod +x /mcp/entrypoint.sh && chown -R 101:101 /mcp

USER 101
ENTRYPOINT ["/mcp/entrypoint.sh"]
