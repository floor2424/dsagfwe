import { executeRoutedChat, type ChatMessage, type GatewayOverride } from './_router.js';

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as {
      model?: string;
      messages?: ChatMessage[];
      temperature?: number;
      gatewayOverride?: GatewayOverride;
    };

    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return new Response(JSON.stringify({ error: 'messages array is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const env =
      typeof process !== 'undefined' && process.env
        ? (process.env as Record<string, string | undefined>)
        : {};

    const result = await executeRoutedChat({
      model: body.model || 'nvidia/nemotron-3.5-super-vl:free',
      messages: body.messages,
      temperature: body.temperature,
      env,
      override: body.gatewayOverride,
    });

    return new Response(result.stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Served-Model': result.servedModel,
        'X-Routed-Via': result.routedVia,
        'X-Fallback-Trail': result.fallbackTrail,
        'X-Demo-Fallback': String(result.isDemoFallback),
        'Access-Control-Expose-Headers':
          'X-Served-Model, X-Routed-Via, X-Fallback-Trail, X-Demo-Fallback',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected gateway error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
