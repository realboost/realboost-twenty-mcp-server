/**
 * MCP Server
 *
 * Orchestrates MCP SDK server with modular components.
 * Thin layer that delegates to specialized modules for actual work.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  Notification,
  LoggingMessageNotification,
  ToolListChangedNotification,
  JSONRPCNotification,
  JSONRPCError,
} from '@modelcontextprotocol/sdk/types.js';
import { Request, Response } from 'express';
import { randomUUID } from 'crypto';

// Application layer
import { setupMcpHandlers } from './application/mcp-handlers.js';
import { ToolRegistry, createToolRegistry } from './application/tools/tool-registry.js';
import {
  PopulationTool,
  createPopulationTool,
  getPopulationToolDefinition,
} from './application/tools/population-tool.js';

// Infrastructure layer
import { ILogger, createLogger } from './infrastructure/logging/logger.js';
import {
  SessionManager,
  createSessionManager,
} from './infrastructure/http/session-manager.js';
import {
  RequestValidator,
  createRequestValidator,
} from './infrastructure/http/request-validator.js';
import {
  ICensusApiClient,
  createCensusApiClient,
} from './infrastructure/clients/census-api-client.js';

/**
 * Constants
 */
const SESSION_ID_HEADER_NAME = 'mcp-session-id';
const JSON_RPC = '2.0';
const TOOL_REFRESH_INTERVAL_MS = 5000;

/**
 * MCP Server orchestrator
 *
 * Coordinates all modular components to provide MCP server functionality.
 */
export class MCPServer {
  // Core MCP SDK server
  private readonly server: Server;

  // Application layer components
  private readonly toolRegistry: ToolRegistry;
  private readonly populationTool: PopulationTool;

  // Infrastructure layer components
  private readonly logger: ILogger;
  private readonly sessionManager: SessionManager;
  private readonly requestValidator: RequestValidator;
  private readonly censusApiClient: ICensusApiClient;

  // Runtime state
  private toolRefreshInterval: NodeJS.Timeout | undefined;

  constructor(server: Server) {
    this.server = server;

    // Initialize infrastructure
    this.logger = createLogger('mcp-server');
    this.sessionManager = createSessionManager(this.logger);
    this.requestValidator = createRequestValidator(this.logger);
    this.censusApiClient = createCensusApiClient(this.logger);

    // Initialize application layer
    this.toolRegistry = createToolRegistry(this.logger);
    this.populationTool = createPopulationTool(this.censusApiClient, this.logger);

    // Setup MCP protocol handlers
    this.initialize();

    this.logger.info('MCP Server initialized successfully');
  }

  /**
   * Initialize MCP server with handlers and tools
   */
  private initialize(): void {
    // Register tools
    this.toolRegistry.register(
      getPopulationToolDefinition(),
      (args) => this.populationTool.execute(args)
    );

    // Setup MCP request handlers
    setupMcpHandlers(this.server, this.toolRegistry, this.logger);

    // Start tool refresh interval
    this.startToolRefresh();
  }

  /**
   * Start periodic tool refresh notifications
   */
  private startToolRefresh(): void {
    this.toolRefreshInterval = setInterval(() => {
      this.notifyToolListChanged();
    }, TOOL_REFRESH_INTERVAL_MS);

    this.logger.debug('Tool refresh interval started', {
      intervalMs: TOOL_REFRESH_INTERVAL_MS,
    });
  }

  /**
   * Notify all sessions that tool list has changed
   */
  private notifyToolListChanged(): void {
    const transports = this.sessionManager.getAllTransports();

    if (transports.length === 0) {
      return;
    }

    const notification: ToolListChangedNotification = {
      method: 'notifications/tools/list_changed',
    };

    transports.forEach((transport) => {
      this.sendNotification(transport, notification).catch((error) => {
        this.logger.error('Failed to send tool list changed notification', error);
      });
    });

    this.logger.debug('Tool list changed notification sent', {
      sessionCount: transports.length,
    });
  }

  /**
   * Handle HTTP GET requests (SSE streams)
   */
  async handleGetRequest(req: Request, res: Response): Promise<void> {
    const sessionId = req.headers[SESSION_ID_HEADER_NAME] as string | undefined;

    this.logger.debug('Handling GET request', { sessionId });

    // Validate session
    const validation = this.requestValidator.validateSessionId(sessionId);
    if (!validation.valid) {
      this.logger.warn('Invalid session ID in GET request', {
        error: validation.error,
      });

      res
        .status(400)
        .json(this.createErrorResponse('Bad Request: invalid session ID'));
      return;
    }

    const transport = this.sessionManager.get(sessionId!);
    if (!transport) {
      this.logger.warn('Session not found', { sessionId });

      res
        .status(400)
        .json(this.createErrorResponse('Bad Request: session not found'));
      return;
    }

    this.logger.info('Establishing SSE stream', { sessionId });

    await transport.handleRequest(req, res);
    await this.streamMessages(transport);
  }

  /**
   * Handle HTTP POST requests (initialize and standard requests)
   */
  async handlePostRequest(req: Request, res: Response): Promise<void> {
    const sessionId = req.headers[SESSION_ID_HEADER_NAME] as string | undefined;

    this.logger.debug('Handling POST request', {
      sessionId,
      hasBody: !!req.body,
    });

    try {
      // Handle existing session
      if (sessionId && this.sessionManager.has(sessionId)) {
        const transport = this.sessionManager.get(sessionId)!;
        await transport.handleRequest(req, res, req.body);
        return;
      }

      // Handle new session (initialize request)
      if (!sessionId && this.requestValidator.isInitializeRequest(req.body)) {
        this.logger.info('Creating new session');

        const transport = this.sessionManager.createTransport();
        await this.server.connect(transport);
        
        // Set session ID header before handling request
        if (transport.sessionId) {
          res.setHeader(SESSION_ID_HEADER_NAME, transport.sessionId);
        }
        
        await transport.handleRequest(req, res, req.body);

        // Store transport if session was created
        if (transport.sessionId) {
          this.sessionManager.store(transport.sessionId, transport);
          this.logger.info('New session created', {
            sessionId: transport.sessionId,
          });
        }

        return;
      }

      // Invalid request
      this.logger.warn('Invalid POST request', {
        sessionId,
        isInitialize: this.requestValidator.isInitializeRequest(req.body),
      });

      res
        .status(400)
        .json(this.createErrorResponse('Bad Request: invalid session ID or method'));
    } catch (error) {
      this.logger.error(
        'Error handling POST request',
        error instanceof Error ? error : new Error(String(error))
      );

      res.status(500).json(this.createErrorResponse('Internal server error'));
    }
  }

  /**
   * Check if server is healthy
   */
  isHealthy(): boolean {
    return this.toolRefreshInterval !== undefined;
  }

  /**
   * Get all registered tool definitions
   */
  getToolDefinitions(): ReadonlyArray<any> {
    return this.toolRegistry.getToolDefinitions();
  }

  /**
   * Cleanup server resources
   */
  async cleanup(): Promise<void> {
    this.logger.info('Cleaning up MCP server');

    if (this.toolRefreshInterval) {
      clearInterval(this.toolRefreshInterval);
      this.toolRefreshInterval = undefined;
    }

    this.sessionManager.clear();
    await this.server.close();

    this.logger.info('MCP server cleanup complete');
  }

  /**
   * Stream messages to a transport (demo functionality)
   */
  private async streamMessages(transport: any): Promise<void> {
    try {
      const initialMessage: LoggingMessageNotification = {
        method: 'notifications/message',
        params: { level: 'info', data: 'SSE Connection established' },
      };

      await this.sendNotification(transport, initialMessage);

      let messageCount = 0;
      const interval = setInterval(async () => {
        messageCount++;

        const message: LoggingMessageNotification = {
          method: 'notifications/message',
          params: {
            level: 'info',
            data: `Message ${messageCount} at ${new Date().toISOString()}`,
          },
        };

        try {
          await this.sendNotification(transport, message);

          if (messageCount === 2) {
            clearInterval(interval);

            const finalMessage: LoggingMessageNotification = {
              method: 'notifications/message',
              params: { level: 'info', data: 'Streaming complete!' },
            };

            await this.sendNotification(transport, finalMessage);
          }
        } catch (error) {
          this.logger.error('Error streaming message', error as Error);
          clearInterval(interval);
        }
      }, 1000);
    } catch (error) {
      this.logger.error('Error in streamMessages', error as Error);
    }
  }

  /**
   * Send notification to transport
   */
  private async sendNotification(
    transport: any,
    notification: Notification
  ): Promise<void> {
    const rpcNotification: JSONRPCNotification = {
      ...notification,
      jsonrpc: JSON_RPC,
    };

    await transport.send(rpcNotification);
  }

  /**
   * Create JSON-RPC error response
   */
  private createErrorResponse(message: string): JSONRPCError {
    return {
      jsonrpc: JSON_RPC,
      error: {
        code: -32000,
        message,
      },
      id: randomUUID(),
    };
  }
}
