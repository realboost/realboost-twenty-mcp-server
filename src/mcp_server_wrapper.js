import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import CensusUsMCP from "./census_us_mcp.js";

export const MCP_NAME="census";
export const MCP_VERSION="1.0.0";
export class MPCServerWrapper {
    constructor() {
        try {
            this.server = new McpServer({
                name: MCP_NAME,
                version: MCP_VERSION,
            });
        } catch (error) {
            console.error('Error creating MCP server:', error);
            throw error;
        }
    }

    /**
     * Add all components on init
     * @returns {Promise<void>}
     */
    async init() {
        try {

            await this.addComponent(new CensusUsMCP());

        } catch (error) {
            console.error('Error during initialization:', error);
            throw error;
        }
    }

    /**
     * Register a new component (tool, prompt, resource) on the server
     * @param component
     * @returns {Promise<void>}
     */
    async addComponent(component) {
        try {
            await component.registerOnServer({mcpServer: this.server});
        } catch (error) {
            console.error('Error adding component:', error);
            throw error;
        }
    }

    getServer() {
        return this.server;
    }

}
