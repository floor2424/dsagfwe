import { getGatewayStatus, type GatewayOverride } from './_router.js';

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request): Promise<Response> {
  const env =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, string | undefined>)
      : {};

  let override: GatewayOverride | undefined;
  if (req.method === 'POST') {
    try {
      const body = (await req.json()) as { gatewayOverride?: GatewayOverride };
      override = body.gatewayOverride;
    } catch {
      override = undefined;
    }
  }

  const status = await getGatewayStatus(env, override);
  return new Response(JSON.stringify(status), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
