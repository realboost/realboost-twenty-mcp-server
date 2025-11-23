FROM node:lts-alpine AS base
FROM base AS builder

RUN apk add --no-cache bash curl envsubst ca-certificates && \
    update-ca-certificates

WORKDIR /usr/src/app

COPY package*.json yarn*.lock ./
RUN if [ -f "yarn.lock" ]; then echo "building with yarn"; yarn install --frozen-lockfile; elif [ -f "package-lock.json" ]; then npm ci; else npm install; fi


COPY tsconfig.json ./
COPY src ./src
COPY public ./public
RUN npm run pack && npm prune --production

FROM base

RUN mkdir /mcp
COPY --from=builder /usr/src/app/dist/index.js /mcp
COPY --from=builder /usr/src/app/public /mcp/public
ADD ./mcp.json /mcp
ADD ./entrypoint.sh /mcp
RUN chmod +x /mcp/entrypoint.sh && chown -R 101:101 /mcp

# Internal container port
ENV PORT=8080
ENV PUBLIC_PATH=/mcp/public

# Expose internal port 8080 (mapped to 5008 externally)
EXPOSE 8080

USER 101
ENTRYPOINT ["/mcp/entrypoint.sh"]
