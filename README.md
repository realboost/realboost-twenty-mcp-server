# EY.ai MCP Server (NodeJS) Starterkit Census Data 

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
   ```bash
   git clone https://github.com/ey-org/ey-ai-art-census-mcp-server.git
   cd ey-ai-art-census-mcp-server
   ```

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
   
   The home page provides an interactive interface for testing MCP tools with automatic session management.

#### For k3d Development

Import the image into your k3d cluster:
```bash
npm run build:k3d
```

This will check your k3d setup, build the Docker image, and import it into the ey-art-cluster for local development.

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


## Integrating with AI Agents

Once you have the census MCP server ready, you can integrate it with AI agents using the EY Agent (eya) CLI tool. For detailed instructions on creating and configuring MCP contexts for your agents, please refer to the comprehensive documentation:

**📖 [MCP Context Creation Guide](https://agentruntime.ey.com/docs/mcp/create-mcp-context)**

> **⚠️ Important**: You must be connected to the **EY Connect Tunnel** to access the documentation site above.

## Deployment Verification

After deployment, you can verify the MCP server is running correctly:

```bash
# Check deployment status
kubectl get deployment ey-art-census-mcp-server -n eya-operator-system
```
```bash
# Check pod status and logs
kubectl get pods -n eya-operator-system -l app=ey-art-census-mcp-server
```
```bash
# Check pod logs
kubectl logs -n eya-operator-system -l app=ey-art-census-mcp-server
```

## Testing Deployed MCP Server

### Option 1: Interactive Web Interface (Recommended)

Port-forward the service and access the interactive home page:

```bash
# Forward the service to local port 3500
kubectl port-forward svc/ey-art-census-mcp-server -n eya-operator-system 3500:80

# Open the interactive interface in your browser
open http://localhost:3500/
```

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

### Option 3: Manual curl Commands

For scripting or CI/CD testing:

```bash
# Step 1: Initialize session and capture session ID
SESSION_ID=$(curl -X POST http://localhost:3500/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' \
  -s -D - | grep -i 'mcp-session-id:' | cut -d' ' -f2 | tr -d '\r')

# Step 2: Call tools with session ID
curl -X POST http://localhost:3500/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "mcp-session-id: $SESSION_ID" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get-population","arguments":{"states":[48,36]}}}'
```

## CI/CD Setup for GitHub Actions

This repository includes a helper script to configure required GitHub repository Variables and Secrets for the shared EY Fabric workflows used by:
- .github/workflows/pr-validate-release.yml
- .github/workflows/release-publish.yml

Prerequisites:
- GitHub CLI installed and authenticated (gh auth login)

Quick start:
1. Optionally copy the provided .env.example to .env and fill in values.
2. Run the script:

```bash
scripts/configure-gh-workflows.sh
```

Options:
- --repo owner/name         Target repository (defaults to current git origin)
- --env-file <path>         Load values from a custom env file
- --dry-run                 Preview without applying changes
- --force                   Overwrite existing variables/secrets

Examples:
```bash
# Use detected repo and .env if present
scripts/configure-gh-workflows.sh

# Specify repo explicitly and custom env
scripts/configure-gh-workflows.sh --repo yourorg/yourrepo --env-file .env.ci

# Preview changes
scripts/configure-gh-workflows.sh --dry-run

# Overwrite existing values
scripts/configure-gh-workflows.sh --force
```

Notes:
- The script sets reasonable defaults and placeholder secrets; replace with real values via .env or --env-file.
- It is idempotent and will skip already-set values unless --force is used.


## Null Platform application registration

Use the helper script to register this repository as an application in Null Platform via the `np` CLI. It parses the namespace_id from a composite string and detects the repo URL from git automatically.

Example:

```bash
# Provide the composite account string directly or via NULL_ACCOUNT env
./register.sh "organization=1645150498:account=1710883122:namespace=862325401"

# With options
./register.sh "$NULL_ACCOUNT" --name "Census MCP" --auto-deploy

# Preview JSON without executing
./register.sh "$NULL_ACCOUNT" --dry-run
```

Flags:
- --name NAME          Override application name (defaults to repo name)
- --app-path PATH      Optional repository app path (null by default)
- --auto-deploy        Set auto_deploy_on_creation=true (false by default)
- --dry-run            Print payload and skip execution

Requirements:
- `np` CLI installed and authenticated
- git repository with an `origin` remote


## Learn More About ART
For comprehensive documentation about the Agent Runtime (ART) platform, visit: [ART Docs](https://agentruntime.ey.com/)

> Note: You must be connected to the EY Connect Tunnel to access the documentation site.

## License

Copyright © 2025 Ernst & Young LLP. All Rights Reserved.

This software and associated documentation files (the "Software") are the proprietary information of Ernst & Young LLP. The Software is provided for internal use only and may not be distributed, modified, or used outside of Ernst & Young LLP without express written permission.

## Disclaimer

This software is provided "AS IS" without warranty of any kind, either express or implied, including but not limited to the implied warranties of merchantability, fitness for a particular purpose, or non-infringement. In no event shall Ernst & Young LLP be liable for any claim, damages, or other liability arising from the use of this software.

The content and functionality provided by this MCP server are for demonstration and development purposes. Data retrieved from external sources (such as the US Census Bureau) is provided as-is and Ernst & Young LLP makes no representations or warranties regarding the accuracy, completeness, or timeliness of such data.
