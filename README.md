# EY.ai Art MCP Server Starter Kit Census Data (NodeJS)

## Overview

This repository contains a sample census MCP (Model Context Protocol) server built for the EY.ai ART Runtime. This MCP server provides US Census Bureau data capabilities that can be integrated with AI agents, enabling them to:

1. **Fetch population data** from the US Census Bureau's 2020 Decennial Census
2. **Query by FIPS state codes** for specific states or all states nationwide
3. **Access demographic information** for geographic regions through standardized MCP protocols
4. **Provide location-based census services** using official government data sources

The server follows the Model Context Protocol specification, allowing AI agents to seamlessly integrate census data functionality into their workflows.

Though this MCP server can be deployed independently in any K8s environment, it is meant to be deployed on the ART Platform to extend AI agents with census data capabilities. **Before you can deploy and test this MCP server with agents in ART, you must first initialize the platform** by following the setup instructions in the [EY AI ART Runtime](https://github.com/ey-org/ey-ai-art-cli?tab=readme-ov-file#-initialize-the-art-runtime) documentation.

## Features

- **Census Data Integration**: Real-time population information from the US Census Bureau's 2020 Decennial Census
- **FIPS Code Support**: Query data using Federal Information Processing Standards state codes
- **Flexible Queries**: Support for single state, multiple states, or nationwide data retrieval
- **Official Government Data**: Direct access to authoritative US Census Bureau datasets
- **MCP Compliance**: Full compatibility with the Model Context Protocol specification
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

5. Open the MCP Inspector (in another terminal):
   ```bash
   npm run mcp-inspect
   ```

The MCP Inspector will open in your browser at http://localhost:6274, allowing you to test and debug the MCP server's tools and capabilities.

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
   # MCP Server home page
   open http://localhost:5008/
   
   # MCP protocol endpoint
   curl http://localhost:5008/mcp
   
   # Health check
   curl http://localhost:5008/health
   ```

#### For k3d Development

Import the image into your k3d cluster:
```bash
npm run build:k3d
```

This will check your k3d setup, build the Docker image, and import it into the ey-art-cluster for local development.

## Available Scripts

### Deployment Commands

| Command | Description |
|---------|-------------|
| `npm run deploy` | Deploys to Kubernetes using k8s/deployment.yaml |
| `npm run deploy:watch` | Deploys and watches rollout status in eya-operator-system namespace |
| `npm run build:deploy` | Complete deployment workflow: build for k3d → deploy → monitor status |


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

## Test the mcp server in MCP inspector


```bash
# Portforward the MCP server service to access it locally
kubectl port-forward svc/ey-art-census-mcp-server -n eya-operator-system 3500:80
```

Use the localhost MCP server URL in the MCP inspector to test the server's capabilities.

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
