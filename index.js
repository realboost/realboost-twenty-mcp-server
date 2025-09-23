import express from "express";
import figlet from "figlet";

import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {MPCServerWrapper} from "./src/mcp_server_wrapper.js";
const HOST = process.env.HOST || '0.0.0.0';
const PORT = process.env.PORT || 3001;

const app = express();
// Declare a route
const wrapper = new MPCServerWrapper();
await wrapper.init();

const clientTransports = new Map();

app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    next();
});
app.get("/sse", async (req, res) => {
    try {
        console.log("New SSE connection");
        console.log(`Query parameters: ${JSON.stringify(req.query)}`);

        // Create a new SSE transport
        const newTransport = new SSEServerTransport("/messages", res);
        const sessionId = newTransport.sessionId;

        console.log(`SSE transport created with sessionId: ${sessionId}`);

        // Store the transport in the map
        clientTransports.set(sessionId, newTransport);

        console.log(`SSE connection established for sessionId: ${sessionId}`);
        console.log(`Current active connections: ${clientTransports.size}`);

        // Connect the transport to the MCP server
        await wrapper.getServer().connect(newTransport);

        // Clean up when connection closes
        req.on('close', () => {
            console.log(`Client ${sessionId} disconnected`);
            clientTransports.delete(sessionId);
            console.log(`Remaining active connections: ${clientTransports.size}`);
        });
    } catch (error) {
        console.error("Error establishing SSE connection:", error);
        if (!res.headersSent) {
            res.status(500).json({
                error: `Error establishing SSE connection: ${error.message}`
            });
        }
    }
});

app.post("/messages", async (req, res) => {
    // Get sessionId from query parameters
    const sessionId = req.query.sessionId;
    console.log(`Received message for sessionId ${sessionId}`);
    console.log(`Query parameters: ${JSON.stringify(req.query)}`);
    console.log(`Available sessionIds: ${Array.from(clientTransports.keys()).join(', ')}`);

    // Check if we have an active transport for this sessionId
    let activeSessionId = sessionId;
    if (!activeSessionId || !clientTransports.has(activeSessionId)) {
        console.log(`No transport found for sessionId: ${activeSessionId}`);

        // If clientId is provided but sessionId is not, try using clientId
        const clientId = req.query.clientId;
        if (clientId && clientTransports.has(clientId)) {
            console.log(`Found transport using clientId: ${clientId}`);
            activeSessionId = clientId; // Use clientId as sessionId
        } else {
            console.log(`No transport found for clientId: ${clientId}`);
            console.log(`Body: ${JSON.stringify(req.body)}`);
            return res.status(400).json({
                error: "No active SSE connection found for this client"
            });
        }
    }

    try {
        const transport = clientTransports.get(activeSessionId);
        console.log(`Found transport for sessionId: ${activeSessionId}`);

        // Check if the transport is valid and has an active connection
        if (!transport) {
            throw new Error(`Transport not found for sessionId: ${activeSessionId}`);
        }

        // Handle the message
        await transport.handlePostMessage(req, res);

        // If we get here, the message was handled successfully
        console.log(`Message handled successfully for sessionId: ${activeSessionId}`);
    } catch (error) {
        console.error(`Error handling message for sessionId ${activeSessionId}:`, error);

        // Only send response if headers haven't been sent yet
        if (!res.headersSent) {
            res.status(500).json({
                error: `Error handling message: ${error.message}`
            });
        } else {
            console.log(`Headers already sent, cannot send error response for sessionId: ${activeSessionId}`);
        }
    }
});
app.get('/health', async (req, res) => {
    res.json({ status: 'ok' });
});

// Run the server!
const start = async () => {
    try {

        console.error(figlet.textSync('EY MCP SERVER', {
            font: 'Standard', // Try 'Slant', 'Big', 'Small', etc.
            horizontalLayout: 'default',
            verticalLayout: 'default'
        }));

        console.error(`Starting MCP Server on ${HOST}:${PORT}`);
        await app.listen(PORT, HOST);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
start();
