# EY.ai Agent Runtime MCP Server Starter Kit

This MCP Server is a template that can be used to integrate with your data source and return information using the Model Context Protocol 
to the invoking LLM or DLM. 

To add your component (resource, prompt, tool) just go to `src/mcp_server_wrapper.js` and add it to the init

To update the MCP Server interface, update the following method of the module.

```javascript
async registerOnServer({mcpServer}) {
    mcpServer.tool("get-population",
        "Returns population for the required states, if all use *",
        {
            states: z.array(z.number().describe("State code number")).describe("List of states to query population for, use * for all")
        },
        this.getPopulationData.bind(this))
}
```

You use `zod` to define the rules for the information that will be supplied through the protocol to the binding. 


```javascript
 async init() {
   await this.addComponent(new CensusUsMCP());
   //Add here yout component
}
```

you can change the name of the MCP and the version in `src/mcp_server_wrapper.js` changing the values of the constants
```javascript
export const MCP_NAME="census";
export const MCP_VERSION="1.0.0";
```

### Testing locally

You run the MCP Server using `npm run dev`

You can then run the MCP Inspector with `npm run mcp`

Also if you want to test it locally with `claude.ai`

Edit `~/Library/Application\ Support/Claude/claude_desktop_config.json`
and add

```json
{
    "mcpServers": {
        "<mcp name>": {
            "command": "node",
            "args": [
                "<project directory>/index_cmd.js"
            ]
        }
    }
}
```


