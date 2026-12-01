#!/usr/bin/env bun
/**
 * Maestro — the Master Software Development Instructions as an executable
 * MCP orchestration layer.
 *
 * Default transport: stdio (for Claude Desktop, Claude Code, Cursor, and any
 * MCP client that spawns servers). Optional: --http [host:]port for a
 * stateless Streamable HTTP endpoint.
 *
 *   bun src/index.ts            # stdio
 *   bun src/index.ts --http     # HTTP on 127.0.0.1:3100
 *   bun src/index.ts --http 0.0.0.0:3100
 */
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { SessionContext } from './engine/index';
import { createServer } from './server';
import { startHttpServer } from './http';

const args = process.argv.slice(2);
const httpIdx = args.indexOf('--http');

async function main(): Promise<void> {
  if (httpIdx !== -1) {
    const portArg = args[httpIdx + 1] ?? '';
    startHttpServer(portArg && !portArg.startsWith('-') ? portArg : '');
    return;
  }

  // stdio: one client per process → one shared session context.
  const session = new SessionContext();
  const server = createServer(() => session);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[maestro] stdio transport ready — 12 tools, 5 resources, 3 prompts');
}

main().catch((err) => {
  console.error('[maestro] fatal:', err);
  process.exit(1);
});
