/**
 * Maestro MCP — optional Streamable HTTP transport (stateless).
 *
 * For remote/web MCP clients. Each POST /mcp request gets a fresh server
 * instance (and therefore a fresh session context) — the recommended
 * stateless pattern from the MCP TypeScript SDK examples.
 *
 * Binds to 127.0.0.1 by default for safety; pass --http 0.0.0.0:3100 to
 * expose externally (put it behind an authenticating proxy if you do).
 */
import express from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SessionContext } from './engine/index';
import { createServer } from './server';

export function startHttpServer(portArg: string): void {
  let host = '127.0.0.1';
  let port = 3100;
  if (portArg.includes(':')) {
    const [h, p] = portArg.split(':');
    if (h) host = h;
    port = parseInt(p, 10) || 3100;
  } else if (portArg) {
    port = parseInt(portArg, 10) || 3100;
  }

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, server: 'maestro', version: '1.0.0', transport: 'streamable-http (stateless)' });
  });

  app.post('/mcp', async (req, res) => {
    const server = createServer(() => new SessionContext());
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  });

  app.listen(port, host, () => {
    console.error(`[maestro] streamable HTTP listening on http://${host}:${port}/mcp (stateless)`);
  });
}
