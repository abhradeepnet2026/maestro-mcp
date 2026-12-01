/**
 * Maestro MCP — server factory.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { SessionContext } from './engine/index';
import { registerTools } from './tools';
import { registerResources } from './resources';
import { registerPrompts } from './prompts';

export function createServer(getSession: () => SessionContext): McpServer {
  const server = new McpServer({
    name: 'maestro',
    version: '1.0.0',
  });

  registerTools(server, getSession);
  registerResources(server);
  registerPrompts(server, getSession);

  return server;
}
