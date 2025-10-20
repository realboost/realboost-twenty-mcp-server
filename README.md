# EY AI Art Census MCP Server

A census data MCP (Model Context Protocol) server for EY AI Art.

## Prerequisites

- Node.js
- TypeScript
- Docker
- k3d (for local Kubernetes development)
- kubectl (for deployment)

## Available Scripts

### Development

#### `npm run build`
Compiles TypeScript to JavaScript and makes the output executable.
```bash
npm run build
```

#### `npm run mcp`
Kills any existing processes on ports 6274 and 6277, builds the project, and starts the MCP inspector.
```bash
npm run mcp
```

#### `npm run mcp-inspect`
Opens the MCP inspector in your browser at http://localhost:6274.
```bash
npm run mcp-inspect
```

### Docker Operations

#### `npm run docker:image-name`
Displays the Docker image name that will be used (based on package.json name).
```bash
npm run docker:image-name
```

#### `npm run docker:build`
Builds the Docker image with the generated name.
```bash
npm run docker:build
```

### k3d Development

#### `npm run k3d:check`
Checks if k3d is installed and if the ey-art-cluster is running.
```bash
npm run k3d:check
```

#### `npm run k3d:import`
Imports the Docker image into the k3d cluster.
```bash
npm run k3d:import
```

#### `npm run build:k3d`
Complete k3d workflow: checks k3d setup, builds Docker image, imports to cluster.
```bash
npm run build:k3d
```

### Deployment

#### `npm run deploy`
Deploys the application to Kubernetes using the deployment configuration in the `eya-operator-system` namespace.
```bash
npm run deploy
```

#### `npm run deploy:watch`
Deploys the application and watches the rollout status in the `eya-operator-system` namespace.
```bash
npm run deploy:watch
```

#### `npm run build:deploy`
Complete deployment workflow: builds for k3d, then deploys with status monitoring.
```bash
npm run build:deploy
```

### Deployment Verification

After deployment, you can verify the application is running correctly:

```bash
# Check deployment status
kubectl get deployment ey-art-census-mcp-server -n eya-operator-system

# Check pod status
kubectl get pods -n eya-operator-system -l app=ey-art-census-mcp-server

# View pod logs
kubectl logs -n eya-operator-system -l app=ey-art-census-mcp-server

# Describe deployment for detailed information
kubectl describe deployment ey-art-census-mcp-server -n eya-operator-system
```

## Quick Start

1. **Development Setup**:
   ```bash
   npm install
   npm run build
   ```

2. **Start MCP Server**:
   ```bash
   npm run mcp
   ```

3. **Open Inspector** (in another terminal):
   ```bash
   npm run mcp-inspect
   ```

## Deployment Workflow

For local k3d development:
```bash
npm run build:deploy
```

This will:
1. Check k3d setup
2. Build Docker image
3. Import image to k3d cluster
4. Deploy to Kubernetes in the `eya-operator-system` namespace
5. Monitor deployment status

**After deployment, verify with:**
```bash
kubectl get pods -n eya-operator-system -l app=ey-art-census-mcp-server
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
