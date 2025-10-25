/**
 * Domain Types
 *
 * Framework-agnostic types representing core business entities.
 * These types are independent of MCP SDK, Express, or any external framework.
 */

/**
 * Raw response from Census API
 * First row contains headers, subsequent rows contain data
 */
export type CensusApiResponse = string[][];

/**
 * Parsed Census data with strongly-typed fields
 */
export interface CensusData {
  readonly stateName: string;
  readonly population: number;
  readonly stateCode: string;
}

/**
 * Request for population data
 */
export interface PopulationRequest {
  readonly states: ReadonlyArray<number>;
}

/**
 * Result of a population data query
 */
export interface PopulationResult {
  readonly success: boolean;
  readonly data?: ReadonlyArray<CensusData>;
  readonly formattedOutput?: string;
  readonly error?: string;
}

/**
 * Configuration for Census API client
 */
export interface CensusApiConfig {
  readonly baseUrl: string;
  readonly timeout?: number;
}

/**
 * Tool definition for MCP server
 */
export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: ToolInputSchema;
}

/**
 * JSON Schema for tool input
 */
export interface ToolInputSchema {
  readonly type: 'object';
  readonly properties: Record<string, unknown>;
  readonly required: ReadonlyArray<string>;
}

/**
 * Result of tool execution
 * Matches MCP SDK CallToolResult type
 */
export interface ToolResult {
  readonly content: ReadonlyArray<{
    readonly type: 'text';
    readonly text: string;
  }>;
  readonly isError?: boolean;
  readonly _meta?: Record<string, unknown>;
}

/**
 * Health check status
 */
export interface HealthStatus {
  readonly status: 'healthy' | 'degraded' | 'unhealthy';
  readonly timestamp: string;
  readonly uptime: number;
  readonly service: string;
  readonly version: string;
  readonly checks: {
    readonly server: 'ok' | 'degraded';
  };
}

/**
 * Logging levels
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Structured log entry
 */
export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly timestamp: string;
  readonly context?: Record<string, unknown>;
  readonly error?: Error;
}
