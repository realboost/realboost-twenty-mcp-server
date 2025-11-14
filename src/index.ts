#!/usr/bin/env node
import express, { Request, Response } from "express";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { MCPServer } from "./server.js";

// Default port - check environment variable first, then command-line args
let PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8080;

// Parse command-line arguments for --port=XXXX (overrides environment variable)
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg.startsWith("--port=")) {
    const value = parseInt(arg.split("=")[1], 10);
    if (!isNaN(value)) {
      PORT = value;
    } else {
      console.error("Invalid value for --port");
      process.exit(1);
    }
  }
}

const server = new MCPServer(
  new Server(
    {
      name: "mcp-server",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
        logging: {},
      },
    }
  )
);

const app = express();

// Enable CORS for MCP Inspector
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Accept, mcp-session-id');
  res.header('Access-Control-Expose-Headers', 'mcp-session-id');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());

const router = express.Router();

// Landing page with MCP connection instructions
router.get("/", (req: Request, res: Response) => {
  const host = req.get('host') || `localhost:${PORT}`;
  const protocol = req.protocol;

  res.send(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MCP Server</title>
  <style>
    body {
      font-family: sans-serif;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 20px;
      line-height: 1.6;
    }
    h1 { margin-top: 0; }
    h2 { margin-top: 30px; border-bottom: 1px solid #ccc; padding-bottom: 5px; }
    pre {
      background: #f5f5f5;
      padding: 15px;
      border: 1px solid #ddd;
      overflow-x: auto;
    }
    code { font-family: monospace; }
  </style>
</head>
<body>
  <h1>MCP Server</h1>
  <p>Server running at <strong>${protocol}://${host}</strong></p>

  <h2>Endpoints</h2>
  <ul>
    <li><strong>${protocol}://${host}/mcp</strong> - MCP protocol endpoint</li>
    <li><strong>${protocol}://${host}/health</strong> - Health check</li>
  </ul>

  <h2>Connect with Claude Desktop</h2>
  <p>Add to <code>claude_desktop_config.json</code>:</p>
  <pre>{
  "mcpServers": {
    "census": {
      "url": "${protocol}://${host}/mcp"
    }
  }
}</pre>

  <h2>Connect with MCP Inspector</h2>
  <pre>npx @modelcontextprotocol/inspector --transport http --server-url ${protocol}://${host}/mcp</pre>

  <h2>Available Tools</h2>
  <ul>
    <li><strong>get-population</strong> - Get US Census population data by state code</li>
  </ul>

  <h2>Example Request</h2>
  <pre>curl -X POST ${protocol}://${host}/mcp \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {},
      "clientInfo": {"name": "test", "version": "1.0.0"}
    }
  }'</pre>
</body>
</html>
  `);
});

// Health check endpoint
router.get("/health", (req: Request, res: Response) => {
  const healthCheck = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: "mcp-server",
    version: "1.0.0",
    checks: {
      server: server.isHealthy() ? "ok" : "degraded"
    }
  };

  const httpStatus = healthCheck.checks.server === "ok" ? 200 : 503;
  res.status(httpStatus).json(healthCheck);
});

// single endpoint for the client to send messages to
const MCP_ENDPOINT = "/mcp";

router.post(MCP_ENDPOINT, async (req: Request, res: Response) => {
  await server.handlePostRequest(req, res);
});

router.get(MCP_ENDPOINT, async (req: Request, res: Response) => {
  await server.handleGetRequest(req, res);
});

router.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

app.use("/", router);

app.listen(PORT, () => {
  console.log(`MCP Streamable HTTP Server listening on port ${PORT}`);
});

process.on("SIGINT", async () => {
  console.log("Shutting down server...");
  await server.cleanup();
  process.exit(0);
});
