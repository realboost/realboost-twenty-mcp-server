# EY.ai MCP Server TypeScript Starterkit Census Data 

## Overview

This repository contains a sample census MCP (Model Context Protocol) server. This MCP server provides US Census Bureau data capabilities that can be integrated with AI agents, enabling them to:

1. **Fetch population data** from the US Census Bureau's 2020 Decennial Census
2. **Query by FIPS state codes** for specific states or all states nationwide
3. **Access demographic information** for geographic regions through standardized MCP protocols
4. **Provide location-based census services** using official government data sources

The server follows the Model Context Protocol specification, allowing AI agents to seamlessly integrate census data functionality into their workflows.

Though this MCP server can be deployed independently in any K8s environment, it can be deployed on the Agent Runtime Platform to extend AI agents with census data capabilities. **Before you can deploy and test this MCP server with agents in ART, you must first initialize the platform** by following the setup instructions in the [EY AI ART Runtime](https://github.com/ey-org/ey-ai-art-cli?tab=readme-ov-file#-initialize-the-art-runtime) documentation.

## Features

- **Census Data Integration**: Real-time population information from the US Census Bureau's 2020 Decennial Census
- **FIPS Code Support**: Query data using Federal Information Processing Standards state codes
- **Flexible Queries**: Support for single state, multiple states, or nationwide data retrieval
- **Official Government Data**: Direct access to authoritative US Census Bureau datasets
- **MCP Compliance**: Full compatibility with the Model Context Protocol specification
- **Interactive Web Interface**: Browser-based testing with automatic session management
- **Dynamic curl Examples**: Copy-paste ready commands that work from any host
- **Containerized Deployment**: K8s-ready for easy deployment and scaling

## Local Development

### Prerequisites

- Node.js 18+ and npm
- TypeScript 5.0+
- Docker Desktop (running)
- k3d local cluster
- kubectl v1.20+
- MCP Inspector (installed via npm)

### Local Setup

1. Clone the repository:

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the TypeScript project:
   ```bash
   npm run build
   ```

4. Start the MCP server:
   ```bash
   npm run mcp
   ```

5. Access the server:
   - **Home Page**: http://localhost:5008/ (interactive testing interface)
   - **MCP Endpoint**: http://localhost:5008/mcp
   - **Health Check**: http://localhost:5008/health

6. (Optional) Open the MCP Inspector:
   ```bash
   npm run mcp-inspect
   ```
   The MCP Inspector will open at http://localhost:6274 for advanced debugging.

### Testing with the Interactive Web Interface

The home page provides an interactive testing interface with:

- **Quick Start Guide**: Step-by-step instructions with visual feedback
- **Session Management**: Automatic session creation and ID capture
- **Tool Testing**: One-click curl command execution
- **Dynamic Examples**: Commands automatically adapt to your host/port

**Quick Test Workflow**:
1. Visit http://localhost:5008/
2. Click "Initialize & Get Session" to create an MCP session
3. Click "Copy Command" on Step 2 to copy the tool call with your session ID
4. Paste into your terminal to execute the census data query

All curl commands shown on the home page work from any host - they dynamically use the server's actual URL.

### Docker Setup

#### Port Configuration
- **Internal Container Port**: 8080 (configured in Dockerfile)
- **External Host Port**: 5008 (mapped via Docker port binding)
- **Port Mapping**: `-p 5008:8080` maps external port 5008 to internal port 8080

#### Docker Commands

1. Build the Docker image:
   ```bash
   npm run docker-build
   ```

2. Run the Docker container:
   ```bash
   npm run docker-run
   ```
   This runs the container in detached mode with port mapping `5008:8080`.

3. Stop the Docker container:
   ```bash
   npm run docker-stop
   ```

4. Access the running server:
   ```bash
   # Interactive home page with testing interface
   open http://localhost:5008/
   
   # MCP protocol endpoint
   curl http://localhost:5008/mcp
   
   # Health check
   curl http://localhost:5008/health
   ```


## Available Scripts

### Development Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build TypeScript project to `build/` directory |
| `npm start` | Start MCP server (port 5008) |
| `npm run mcp` | Start MCP server with Inspector |
| `npm run mcp-inspect` | Open MCP Inspector only |
| `npm test` | Run test suite |
| `npm run test:coverage` | Run tests with coverage report |

### Docker Commands

| Command | Description |
|---------|-------------|
| `npm run docker-build` | Build Docker image |
| `npm run docker-run` | Run container (detached, port 5008:8080) |
| `npm run docker-stop` | Stop and remove running container |
| `npm run build:k3d` | Build and import into k3d cluster |

### Deployment Commands

| Command | Description |
|---------|-------------|
| `npm run deploy` | Deploy to Kubernetes using k8s/deployment.yaml |
| `npm run deploy:watch` | Deploy and watch rollout status |
| `npm run build:deploy` | Complete workflow: build → deploy → monitor |


The home page provides:
- One-click session initialization
- Copy-paste ready curl commands with automatic session ID injection
- Real-time testing without manual session management
- Dynamic examples that adapt to your host

### Option 2: MCP Inspector

Use the MCP Inspector for advanced debugging:

```bash
# With port-forward active (see above)
npx @modelcontextprotocol/inspector --transport http --server-url http://localhost:3500/mcp
```

## Learn More About Agent Runtime
For comprehensive documentation about the Agent Runtime (ART) platform, visit: [ART Docs](https://agentruntime.ey.com/)

> Note: You must be connected to the EY Connect Tunnel to access the documentation site.

## License

Copyright © 2025 EY. All rights reserved.

## Disclaimer

This starter kit is provided by the Fabric platform team to accelerate your application deployment to our Multi-tenant KaaS cluster only for the scope of Dev/QA environments with no client data.

By using this kit, your team acknowledges and agrees to the following:
- Workspace owner Responsibility: Responsible for the security, compliance and operational integrity of the application and configuration deployed using this starter kit
- Mandatory checks: It is teams’ duty to ensure all code and container images using Fabric portal developer journey workflow pipeline meet the organizational Infosec requirements. This includes, but is not limited to Vulnerability scanning of code (SAST/DAST), OSS and License compliance, Secrets management (no hardcoded secrets in manifest or code)
- Starter kit as a starting point: This starter kits provides a foundational path to app deployment. It is your responsibility to review and ensure that all generated manifests, and codes meets organizational policies and security best policies.