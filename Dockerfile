FROM node:lts-alpine

RUN apk add bash curl envsubst

# Install np-agent and ensure it's in the PATH
RUN curl https://cli.nullplatform.com/agent/install.sh | bash
RUN ls -la ~/.local/bin/ || echo "np-agent install directory not found"
RUN if [ -f ~/.local/bin/np-agent ]; then \
        cp ~/.local/bin/np-agent /usr/local/bin/; \
    else \
        echo "np-agent not found, skipping"; \
    fi


WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci --only=production

RUN mkdir /mcp

ADD ./mcp.json /mcp/mcp.json 

ADD ./entrypoint.sh /mcp/entrypoint.sh

COPY . .

ENTRYPOINT ["/mcp/entrypoint.sh"]
