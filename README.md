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
