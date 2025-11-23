/**
 * Type definitions for HTML generation functions
 * 
 * Provides type safety for server-side rendering and dynamic content generation
 */

import type { ToolDefinition } from '../domain/types.js';

/**
 * Configuration for dynamic home page content
 */
export interface HomePageConfig {
  TITLE: string;
  SERVER_NAME: string;
  TECH_STACK: string;
  DESCRIPTION: string;
}

/**
 * Dynamic configuration with generated HTML content
 */
export interface DynamicConfig extends HomePageConfig {
  CONTENT_HTML: string;
}

/**
 * JSON Schema property definition
 */
export interface SchemaProperty {
  type: string;
  description?: string;
  enum?: string[];
  items?: {
    type: string;
  };
}

/**
 * JSON Schema properties map
 */
export interface SchemaProperties {
  [key: string]: SchemaProperty;
}

/**
 * Example parameters for tool demonstration
 */
export interface ExampleParams {
  [key: string]: any;
}

/**
 * Tool with complete schema information
 */
export interface ToolWithSchema {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: SchemaProperties;
    required?: readonly string[];
  };
}

/**
 * HTML generation function return type
 */
export type HTMLContent = string;

/**
 * Port number type
 */
export type Port = number;
