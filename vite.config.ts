import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { executeRoutedChat, getGatewayStatus, type ChatMessage, type GatewayOverride } from './api/_router.js';
import { executeLiveWebSearch } from './api/_search.js';

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function createLocalApiMiddleware(env: Record<string, string | undefined>) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url?.split('?')[0] || '';

    if (url === '/api/search' && req.method === 'POST') {
      try {
        const raw = await readBody(req);
        const parsed = JSON.parse(raw || '{}') as {
          query?: string;
          maxResults?: number;
        };
        const data = await executeLiveWebSearch(
          parsed.query || '',
          parsed.maxResults ?? 6
        );
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Search failed',
            results: [],
          })
        );
      }
      return;
    }

    if (url === '/api/status') {
      try {
        let override: GatewayOverride | undefined;
        if (req.method === 'POST') {
          const raw = await readBody(req);
          if (raw) {
            const parsed = JSON.parse(raw) as { gatewayOverride?: GatewayOverride };
            override = parsed.gatewayOverride;
          }
        }
        const status = await getGatewayStatus({ ...process.env, ...env }, override);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(status));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Status check failed' }));
      }
      return;
    }

    if (url === '/api/chat' && req.method === 'POST') {
      try {
        const raw = await readBody(req);
        const body = JSON.parse(raw || '{}') as {
          model?: string;
          messages?: ChatMessage[];
          temperature?: number;
          gatewayOverride?: GatewayOverride;
        };

        const result = await executeRoutedChat({
          model: body.model || 'nvidia/nemotron-3.5-super-vl:free',
          messages: body.messages || [],
          temperature: body.temperature,
          env: { ...process.env, ...env },
          override: body.gatewayOverride,
        });

        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Served-Model', result.servedModel);
        res.setHeader('X-Routed-Via', result.routedVia);
        res.setHeader('X-Fallback-Trail', result.fallbackTrail);
        res.setHeader('X-Demo-Fallback', String(result.isDemoFallback));

        const reader = result.stream.getReader();
        const pump = async () => {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(Buffer.from(value));
          }
          res.end();
        };
        await pump();
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Chat gateway error' }));
      }
      return;
    }

    next();
  };
}

function serverlessApiPlugin(env: Record<string, string | undefined>): Plugin {
  const middleware = createLocalApiMiddleware(env);
  return {
    name: 'aurachat-serverless-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), serverlessApiPlugin(env)],
    server: {
      host: '0.0.0.0',
      port: 5173,
    },
  };
});
