import { DEFAULT_MODELS, formatRealModelName } from './models';
import type {
  GatewayLiveStatus,
  GatewaySettings,
  Message,
} from '../types';

interface OutboundMessagePart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

interface OutboundMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | OutboundMessagePart[];
}

function formatMessagesForOpenAI(
  messages: Message[],
  customSystemPrompt?: string
): OutboundMessage[] {
  const systemPrompt: OutboundMessage = {
    role: 'system',
    content:
      customSystemPrompt ||
      'You are a helpful, accurate, and thoughtful AI assistant in AuraChat (powered by FreeLLMAPI). Format responses cleanly with Markdown and fenced code blocks when appropriate.',
  };

  const history: OutboundMessage[] = messages.map((m) => {
    if (m.role === 'assistant' || !m.attachments || m.attachments.length === 0) {
      return { role: m.role, content: m.content };
    }

    const parts: OutboundMessagePart[] = [];
    const textFiles = m.attachments.filter((a) => a.kind === 'file');
    const images = m.attachments.filter((a) => a.kind === 'image');

    let combinedText = m.content;
    if (textFiles.length > 0) {
      const fileBlocks = textFiles
        .map(
          (f) =>
            `\n\n--- Attached File: ${f.name} ---\n\`\`\`\n${f.content.slice(0, 24000)}\n\`\`\``
        )
        .join('');
      combinedText = `${combinedText}${fileBlocks}`;
    }

    if (images.length === 0) {
      return { role: 'user', content: combinedText };
    }

    if (combinedText.trim()) {
      parts.push({ type: 'text', text: combinedText });
    }
    for (const img of images) {
      parts.push({
        type: 'image_url',
        image_url: { url: img.content },
      });
    }
    return { role: 'user', content: parts };
  });

  return [systemPrompt, ...history];
}

async function consumeSseStream(
  body: ReadableStream<Uint8Array>,
  onDelta: (delta: string, chunkModelId?: string) => void,
  signal?: AbortSignal
): Promise<string | undefined> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let detectedStreamModel: string | undefined;

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel();
        break;
      }
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') return detectedStreamModel;
        try {
          const parsed = JSON.parse(payload) as {
            model?: string;
            choices?: Array<{
              delta?: { content?: string };
              message?: { content?: string };
            }>;
          };
          if (parsed.model && !detectedStreamModel) {
            detectedStreamModel = parsed.model;
          }
          const choice = parsed.choices?.[0];
          const text = choice?.delta?.content ?? choice?.message?.content ?? '';
          if (text) {
            onDelta(text, detectedStreamModel);
          }
        } catch {
          // Ignore non-JSON keepalive frames
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
  return detectedStreamModel;
}

export async function streamChatCompletion(params: {
  modelId: string;
  upstreamModelId: string;
  messages: Message[];
  gateway: GatewaySettings;
  customSystemPrompt?: string;
  signal?: AbortSignal;
  onDelta: (delta: string, realModelName?: string, realModelId?: string) => void;
}): Promise<{
  servedModelId: string;
  servedModelName: string;
  routedVia: string;
  isDemoFallback: boolean;
}> {
  const outboundMessages = formatMessagesForOpenAI(
    params.messages,
    params.customSystemPrompt
  );

  // Direct browser mode (for local FreeLLMAPI on localhost:3001)
  if (params.gateway.directBrowserMode && params.gateway.freellmapiUrl.trim()) {
    const cleanBase = params.gateway.freellmapiUrl
      .trim()
      .replace(/\/+$/, '');
    const v1Base = cleanBase.endsWith('/v1') ? cleanBase : `${cleanBase}/v1`;
    const targetModel =
      params.gateway.modelOverrides[params.modelId]?.trim() ||
      params.upstreamModelId ||
      'auto';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (params.gateway.freellmapiKey.trim()) {
      headers['Authorization'] = `Bearer ${params.gateway.freellmapiKey.trim()}`;
    }

    const res = await fetch(`${v1Base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: targetModel,
        messages: outboundMessages,
        stream: true,
      }),
      signal: params.signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`FreeLLMAPI upstream returned HTTP ${res.status}`);
    }

    const routedVia =
      res.headers.get('x-routed-via') || `freellmapi/${targetModel}`;
    const chunkModel = await consumeSseStream(
      res.body,
      (delta, streamMod) => {
        const effectiveId = streamMod || targetModel;
        params.onDelta(delta, formatRealModelName(effectiveId), effectiveId);
      },
      params.signal
    );
    const finalModelId = chunkModel || targetModel;
    return {
      servedModelId: finalModelId,
      servedModelName: formatRealModelName(finalModelId),
      routedVia,
      isDemoFallback: false,
    };
  }

  // Serverless /api/chat
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: params.modelId || params.upstreamModelId,
      messages: outboundMessages,
      gatewayOverride: {
        freellmapiUrl: params.gateway.freellmapiUrl || undefined,
        freellmapiKey: params.gateway.freellmapiKey || undefined,
        providerKeys: params.gateway.providerKeys,
        modelOverrides: params.gateway.modelOverrides,
      },
    }),
    signal: params.signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Chat gateway returned HTTP ${res.status}`);
  }

  const headerServedModel =
    res.headers.get('X-Served-Model') || params.upstreamModelId;
  const routedVia = res.headers.get('X-Routed-Via') || headerServedModel;
  const isDemoFallback = res.headers.get('X-Demo-Fallback') === 'true';

  const chunkModel = await consumeSseStream(
    res.body,
    (delta, streamMod) => {
      const effectiveId = streamMod || headerServedModel;
      params.onDelta(delta, formatRealModelName(effectiveId), effectiveId);
    },
    params.signal
  );

  const finalModelId = chunkModel || headerServedModel;
  return {
    servedModelId: finalModelId,
    servedModelName: formatRealModelName(finalModelId),
    routedVia,
    isDemoFallback,
  };
}

export async function fetchGatewayStatus(
  gateway: GatewaySettings
): Promise<GatewayLiveStatus> {
  try {
    const res = await fetch('/api/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gatewayOverride: {
          freellmapiUrl: gateway.freellmapiUrl || undefined,
          freellmapiKey: gateway.freellmapiKey || undefined,
          providerKeys: gateway.providerKeys,
        },
      }),
    });
    if (res.ok) {
      return (await res.json()) as GatewayLiveStatus;
    }
  } catch {
    // Fallback when running on static host without /api
  }
  return {
    ok: true,
    mode: gateway.freellmapiUrl ? 'freellmapi-live' : 'keyless-live',
    freellmapiUrl: gateway.freellmapiUrl || null,
    freellmapiReachable: false,
    configuredProviders: Object.entries(gateway.providerKeys)
      .filter(([, v]) => Boolean(v?.trim()))
      .map(([k]) => k),
    activeModels: DEFAULT_MODELS,
    freellmapiModels: [],
  };
}
