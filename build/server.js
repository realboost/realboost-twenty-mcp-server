import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema, InitializeRequestSchema, SetLevelRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { randomUUID } from "crypto";
const SESSION_ID_HEADER_NAME = "mcp-session-id";
const JSON_RPC = "2.0";
const CENSUS_API_BASE = "https://api.census.gov/data/2020/dec/pl";
// Helper function for making Census API requests
async function makeCensusRequest(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return (await response.json());
    }
    catch (error) {
        console.error("Error making Census request:", error);
        return null;
    }
}
export class MCPServer {
    server;
    // to support multiple simultaneous connections
    transports = {};
    toolInterval;
    getPopulationToolName = "get-population";
    constructor(server) {
        this.server = server;
        this.setupTools();
    }
    async handleGetRequest(req, res) {
        // if server does not offer an SSE stream at this endpoint.
        // res.status(405).set('Allow', 'POST').send('Method Not Allowed')
        const sessionId = req.headers["mcp-session-id"];
        if (!sessionId || !this.transports[sessionId]) {
            res
                .status(400)
                .json(this.createErrorResponse("Bad Request: invalid session ID or method."));
            return;
        }
        console.log(`Establishing SSE stream for session ${sessionId}`);
        const transport = this.transports[sessionId];
        await transport.handleRequest(req, res);
        await this.streamMessages(transport);
        return;
    }
    async handlePostRequest(req, res) {
        const sessionId = req.headers[SESSION_ID_HEADER_NAME];
        let transport;
        try {
            // reuse existing transport
            if (sessionId && this.transports[sessionId]) {
                transport = this.transports[sessionId];
                await transport.handleRequest(req, res, req.body);
                return;
            }
            // create new transport
            if (!sessionId && this.isInitializeRequest(req.body)) {
                const transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => randomUUID(),
                });
                await this.server.connect(transport);
                await transport.handleRequest(req, res, req.body);
                // session ID will only be available (if in not Stateless-Mode)
                // after handling the first request
                const sessionId = transport.sessionId;
                if (sessionId) {
                    this.transports[sessionId] = transport;
                }
                return;
            }
            res
                .status(400)
                .json(this.createErrorResponse("Bad Request: invalid session ID or method."));
            return;
        }
        catch (error) {
            console.error("Error handling MCP request:", error);
            res.status(500).json(this.createErrorResponse("Internal server error."));
            return;
        }
    }
    async cleanup() {
        this.toolInterval?.close();
        await this.server.close();
    }
    setupTools() {
        // Define available tools
        const setToolSchema = () => this.server.setRequestHandler(ListToolsRequestSchema, async () => {
            const getPopulationTool = {
                name: this.getPopulationToolName,
                description: "Get population data for US states by FIPS state code. Pass an array of state codes (e.g., [1, 6, 36] for Alabama, California, New York) or use [0] to get all states.",
                inputSchema: {
                    type: "object",
                    properties: {
                        states: {
                            type: "array",
                            items: {
                                type: "number",
                            },
                            description: "Array of FIPS state codes (e.g., [1, 6, 36]). Use [0] for all states.",
                        },
                    },
                    required: ["states"],
                },
            };
            return {
                tools: [getPopulationTool],
            };
        });
        setToolSchema();
        // set tools dynamically, changing 5 second
        this.toolInterval = setInterval(async () => {
            setToolSchema();
            // to notify client that the tool changed
            Object.values(this.transports).forEach((transport) => {
                const notification = {
                    method: "notifications/tools/list_changed",
                };
                this.sendNotification(transport, notification);
            });
        }, 5000);
        // handle tool calls
        this.server.setRequestHandler(CallToolRequestSchema, async (request, extra) => {
            const args = request.params.arguments;
            const toolName = request.params.name;
            console.log("Received request for tool with argument:", toolName, args);
            if (!args) {
                throw new Error("arguments undefined");
            }
            if (!toolName) {
                throw new Error("tool name undefined");
            }
            if (toolName === this.getPopulationToolName) {
                const states = args.states;
                // Determine the state query string
                let stateQuery = "*";
                if (states && states.length > 0 && states[0] !== 0) {
                    stateQuery = states.join(",");
                }
                const censusUrl = `${CENSUS_API_BASE}?get=NAME,P1_001N&for=state:${stateQuery}`;
                const censusData = await makeCensusRequest(censusUrl);
                if (!censusData) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: "Failed to retrieve census data",
                            },
                        ],
                    };
                }
                if (censusData.length === 0) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: "No census data available",
                            },
                        ],
                    };
                }
                // Format the census data - first row is headers
                const headers = censusData[0];
                const rows = censusData.slice(1);
                let formattedData = `Census Population Data:\n\n`;
                formattedData += `${headers.join("\t")}\n`;
                formattedData += "---\n";
                for (const row of rows) {
                    formattedData += `${row.join("\t")}\n`;
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: formattedData,
                        },
                    ],
                };
            }
            throw new Error("Tool not found");
        });
        // Handle logging/setLevel requests
        this.server.setRequestHandler(SetLevelRequestSchema, async (request) => {
            console.log(`Setting logging level to: ${request.params.level}`);
            return {};
        });
    }
    // send message streaming message every second
    async streamMessages(transport) {
        try {
            // based on LoggingMessageNotificationSchema to trigger setNotificationHandler on client
            const message = {
                method: "notifications/message",
                params: { level: "info", data: "SSE Connection established" },
            };
            this.sendNotification(transport, message);
            let messageCount = 0;
            const interval = setInterval(async () => {
                messageCount++;
                const data = `Message ${messageCount} at ${new Date().toISOString()}`;
                const message = {
                    method: "notifications/message",
                    params: { level: "info", data: data },
                };
                try {
                    this.sendNotification(transport, message);
                    if (messageCount === 2) {
                        clearInterval(interval);
                        const message = {
                            method: "notifications/message",
                            params: { level: "info", data: "Streaming complete!" },
                        };
                        this.sendNotification(transport, message);
                    }
                }
                catch (error) {
                    console.error("Error sending message:", error);
                    clearInterval(interval);
                }
            }, 1000);
        }
        catch (error) {
            console.error("Error sending message:", error);
        }
    }
    async sendNotification(transport, notification) {
        const rpcNotificaiton = {
            ...notification,
            jsonrpc: JSON_RPC,
        };
        await transport.send(rpcNotificaiton);
    }
    createErrorResponse(message) {
        return {
            jsonrpc: "2.0",
            error: {
                code: -32000,
                message: message,
            },
            id: randomUUID(),
        };
    }
    isInitializeRequest(body) {
        const isInitial = (data) => {
            const result = InitializeRequestSchema.safeParse(data);
            return result.success;
        };
        if (Array.isArray(body)) {
            return body.some((request) => isInitial(request));
        }
        return isInitial(body);
    }
}
