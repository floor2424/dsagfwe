/**
 * Serverless FreeLLMAPI Gateway & Real-Model Failover Router
 *
 * Routes by REAL upstream model IDs (no fake alias names):
 * - Connects to any `tashfeenahmed/freellmapi` instance (`FREELLMAPI_BASE_URL`) and
 *   discovers its live `/v1/models?execution_status=ready` catalog
 * - Or routes directly across configured free-tier providers (Groq, Google Gemini,
 *   Cerebras, OpenRouter :free, Mistral, HuggingFace) using their real model IDs
 * - Or serves real keyless free models out-of-the-box (`nvidia/nemotron-3.5-super-vl:free`,
 *   `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `baidu/ernie-5.5-flash-preview:free`,
 *   `nvidia/nemotron-3.5-lightning:free`) with automatic failover!
 */

export interface ChatMessageContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatMessageContentPart[];
}

export type ProviderId =
  | 'freellmapi'
  | 'groq'
  | 'gemini'
  | 'openrouter'
  | 'cerebras'
  | 'mistral'
  | 'huggingface'
  | 'kilo_keyless'
  | 'ovh_keyless';

export interface GatewayOverride {
  freellmapiUrl?: string;
  freellmapiKey?: string;
  providerKeys?: Partial<Record<ProviderId, string>>;
  modelOverrides?: Record<string, string>;
}

export type BrandKind =
  | 'nvidia'
  | 'meta'
  | 'qwen'
  | 'kimi'
  | 'google'
  | 'baidu'
  | 'mistral'
  | 'router';

export interface ActiveModelDescriptor {
  id: string;
  name: string;
  upstreamModelId: string;
  providerLabel: string;
  costPerMessage: number;
  brand: BrandKind;
  tagline: string;
  supportsVision: boolean;
}

interface UpstreamCandidate {
  provider: ProviderId;
  label: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

const KEYLESS_REAL_MODELS: ActiveModelDescriptor[] = [
  {
    id: 'nvidia/nemotron-3.5-super-vl:free',
    name: 'Nemotron 3.5 Super VL',
    upstreamModelId: 'nvidia/nemotron-3.5-super-vl:free',
    providerLabel: 'NVIDIA',
    costPerMessage: 12,
    brand: 'nvidia',
    tagline: 'Multimodal vision-language flagship & deep reasoning',
    supportsVision: true,
  },
  {
    id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    name: 'Nemotron 3 Nano 30B',
    upstreamModelId: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    providerLabel: 'NVIDIA',
    costPerMessage: 8,
    brand: 'nvidia',
    tagline: '30B MoE reasoning model for coding, math & analysis',
    supportsVision: false,
  },
  {
    id: 'baidu/ernie-5.5-flash-preview:free',
    name: 'ERNIE 5.5 Flash',
    upstreamModelId: 'baidu/ernie-5.5-flash-preview:free',
    providerLabel: 'Baidu',
    costPerMessage: 6,
    brand: 'baidu',
    tagline: 'Fast, articulate multilingual writing & structured synthesis',
    supportsVision: false,
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    name: 'Nemotron 3.5 Lightning',
    upstreamModelId: 'nvidia/nemotron-3.5-lightning:free',
    providerLabel: 'NVIDIA',
    costPerMessage: 4,
    brand: 'nvidia',
    tagline: 'Low-latency everyday chat at the lowest token cost',
    supportsVision: false,
  },
];

function cleanBaseUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/v1') ? trimmed : `${trimmed}/v1`;
}

function inferBrand(modelId: string): BrandKind {
  const lower = modelId.toLowerCase();
  if (lower.includes('nemotron') || lower.includes('nvidia')) return 'nvidia';
  if (lower.includes('llama') || lower.includes('meta')) return 'meta';
  if (lower.includes('qwen')) return 'qwen';
  if (lower.includes('kimi') || lower.includes('moonshot')) return 'kimi';
  if (lower.includes('gemini') || lower.includes('gemma') || lower.includes('google'))
    return 'google';
  if (lower.includes('ernie') || lower.includes('baidu')) return 'baidu';
  if (lower.includes('mistral') || lower.includes('codestral')) return 'mistral';
  return 'router';
}

function humanizeModelId(rawId: string): string {
  const known: Record<string, string> = {
    'nvidia/nemotron-3.5-super-vl:free': 'Nemotron 3.5 Super VL',
    'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free': 'Nemotron 3 Nano 30B',
    'baidu/ernie-5.5-flash-preview:free': 'ERNIE 5.5 Flash',
    'nvidia/nemotron-3.5-lightning:free': 'Nemotron 3.5 Lightning',
    'llama-3.3-70b-versatile': 'Llama 3.3 70B Versatile',
    'llama-3.3-70b': 'Llama 3.3 70B',
    'qwen/qwen3-32b': 'Qwen3 32B',
    'qwen/qwen3-32b:free': 'Qwen3 32B',
    'qwen-3-32b': 'Qwen3 32B',
    'moonshotai/kimi-k2-instruct': 'Kimi K2 Instruct',
    'moonshotai/kimi-k2:free': 'Kimi K2',
    'gemini-2.5-flash': 'Gemini 2.5 Flash',
    'gemini-2.5-pro': 'Gemini 2.5 Pro',
    'gemma-3-27b-it': 'Gemma 3 27B IT',
    'google/gemma-3-12b-it:free': 'Gemma 3 12B IT',
    'gemma2-9b-it': 'Gemma 2 9B IT',
    'mistral-large-latest': 'Mistral Large',
    'mistral-small-latest': 'Mistral Small',
    auto: 'FreeLLMAPI Auto Router',
    fusion: 'FreeLLMAPI Fusion',
  };
  if (known[rawId]) return known[rawId];
  const parts = rawId.replace(/:free$/i, '').split('/');
  const leaf = parts[parts.length - 1] || rawId;
  return leaf
    .split(/[-_]+/)
    .map((w) => {
      if (/^\d+(\.\d+)?[bBkKmM]?$/.test(w)) return w.toUpperCase();
      if (/^(vl|it|moe|omni|ai|llm|r1|v2|v3|k2)$/i.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function estimateTokenCost(modelId: string, idx: number): number {
  const lower = modelId.toLowerCase();
  if (lower.includes('70b') || lower.includes('405b') || lower.includes('pro') || lower.includes('large') || lower.includes('super') || lower === 'fusion') {
    return 12;
  }
  if (lower.includes('32b') || lower.includes('30b') || lower.includes('27b') || lower.includes('kimi')) {
    return 8;
  }
  if (lower.includes('flash') && !lower.includes('lightning')) {
    return 6;
  }
  if (lower.includes('8b') || lower.includes('9b') || lower.includes('12b') || lower.includes('lightning') || lower.includes('small')) {
    return 4;
  }
  return [12, 8, 6, 4][idx % 4];
}

export function buildCandidates(
  requestedModel: string,
  env: Record<string, string | undefined>,
  override?: GatewayOverride
): UpstreamCandidate[] {
  const candidates: UpstreamCandidate[] = [];
  const targetModel =
    override?.modelOverrides?.[requestedModel]?.trim() ||
    requestedModel ||
    'nvidia/nemotron-3.5-super-vl:free';

  // 1. Primary FreeLLMAPI Router (if configured)
  const freellmUrl = cleanBaseUrl(
    override?.freellmapiUrl || env.FREELLMAPI_BASE_URL || ''
  );
  const freellmKey = (
    override?.freellmapiKey ||
    env.FREELLMAPI_API_KEY ||
    ''
  ).trim();

  if (freellmUrl) {
    candidates.push({
      provider: 'freellmapi',
      label: 'FreeLLMAPI Router',
      baseUrl: freellmUrl,
      apiKey: freellmKey || undefined,
      model: targetModel,
    });
  }

  // 2. Direct Free-Tier Provider Pool (routes to matching provider first, then fails over)
  const groqKey = (override?.providerKeys?.groq || env.GROQ_API_KEY || '').trim();
  const geminiKey = (
    override?.providerKeys?.gemini ||
    env.GEMINI_API_KEY ||
    env.GOOGLE_API_KEY ||
    ''
  ).trim();
  const cerebrasKey = (
    override?.providerKeys?.cerebras ||
    env.CEREBRAS_API_KEY ||
    ''
  ).trim();
  const openrouterKey = (
    override?.providerKeys?.openrouter ||
    env.OPENROUTER_API_KEY ||
    ''
  ).trim();
  const mistralKey = (
    override?.providerKeys?.mistral ||
    env.MISTRAL_API_KEY ||
    ''
  ).trim();
  const hfKey = (
    override?.providerKeys?.huggingface ||
    env.HF_TOKEN ||
    env.HUGGINGFACE_API_KEY ||
    ''
  ).trim();

  if (groqKey) {
    const groqModels = [
      'llama-3.3-70b-versatile',
      'qwen/qwen3-32b',
      'moonshotai/kimi-k2-instruct',
      'gemma2-9b-it',
    ];
    candidates.push({
      provider: 'groq',
      label: 'Groq',
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      model: groqModels.includes(targetModel) ? targetModel : 'llama-3.3-70b-versatile',
    });
  }

  if (geminiKey) {
    const geminiModels = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemma-3-27b-it'];
    candidates.push({
      provider: 'gemini',
      label: 'Google AI Studio',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKey: geminiKey,
      model: geminiModels.includes(targetModel) ? targetModel : 'gemini-2.5-flash',
    });
  }

  if (cerebrasKey) {
    const cerebrasModels = ['llama-3.3-70b', 'qwen-3-32b', 'llama3.1-8b'];
    candidates.push({
      provider: 'cerebras',
      label: 'Cerebras',
      baseUrl: 'https://api.cerebras.ai/v1',
      apiKey: cerebrasKey,
      model: cerebrasModels.includes(targetModel) ? targetModel : 'llama-3.3-70b',
    });
  }

  if (openrouterKey) {
    candidates.push({
      provider: 'openrouter',
      label: 'OpenRouter',
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: openrouterKey,
      model: targetModel.includes(':free') || targetModel === 'openrouter/free'
        ? targetModel
        : 'openrouter/free',
      extraHeaders: {
        'HTTP-Referer': 'https://aurachat.app',
        'X-Title': 'AuraChat (FreeLLMAPI)',
      },
    });
  }

  if (mistralKey) {
    const mistralModels = ['mistral-large-latest', 'mistral-small-latest', 'codestral-latest'];
    candidates.push({
      provider: 'mistral',
      label: 'Mistral',
      baseUrl: 'https://api.mistral.ai/v1',
      apiKey: mistralKey,
      model: mistralModels.includes(targetModel) ? targetModel : 'mistral-small-latest',
    });
  }

  if (hfKey) {
    candidates.push({
      provider: 'huggingface',
      label: 'HuggingFace',
      baseUrl: 'https://router.huggingface.co/v1',
      apiKey: hfKey,
      model: targetModel.includes('/') && !targetModel.endsWith(':free')
        ? targetModel
        : 'Qwen/Qwen2.5-72B-Instruct',
    });
  }

  // 3. Keyless Free Endpoints (Kilo Gateway :free real models + automatic kilo-auto/free failover)
  if (env.DISABLE_KEYLESS_FALLBACK !== 'true') {
    const kiloModel = targetModel.endsWith(':free') || targetModel === 'kilo-auto/free'
      ? targetModel
      : 'nvidia/nemotron-3.5-super-vl:free';

    candidates.push({
      provider: 'kilo_keyless',
      label: 'Kilo Keyless Free Gateway',
      baseUrl: 'https://api.kilo.ai/api/gateway/v1',
      model: kiloModel,
    });

    if (kiloModel !== 'kilo-auto/free') {
      candidates.push({
        provider: 'kilo_keyless',
        label: 'Kilo Keyless Auto Failover',
        baseUrl: 'https://api.kilo.ai/api/gateway/v1',
        model: 'kilo-auto/free',
      });
    }

    candidates.push({
      provider: 'ovh_keyless',
      label: 'OVH Keyless Free Tier',
      baseUrl: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
      model: 'Meta-Llama-3_3-70B-Instruct',
    });
  }

  return candidates;
}

function extractLastUserPrompt(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === 'user') {
      if (typeof m.content === 'string') return m.content;
      if (Array.isArray(m.content)) {
        return m.content
          .map((p) => (p.type === 'text' ? p.text || '' : '[Attached Image]'))
          .join('\n');
      }
    }
  }
  return '';
}

export function buildOfflineFallbackReply(
  requestedModel: string,
  messages: ChatMessage[],
  trail: string[]
): string {
  const realName = humanizeModelId(requestedModel);
  const prompt = extractLastUserPrompt(messages).trim();
  return (
    `### ${realName} — Offline Notice\n\n` +
    `All upstream endpoints were temporarily unreachable (${trail.join(' → ') || 'network offline'}).\n\n` +
    `Your prompt was: *"${prompt.slice(0, 160)}${prompt.length > 160 ? '...' : ''}"*\n\n` +
    `Open **FreeLLMAPI Gateway** in the bottom-left sidebar to connect your FreeLLMAPI router URL or add a free Groq / Google Gemini / OpenRouter API key.`
  );
}

export async function executeRoutedChat(params: {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  env: Record<string, string | undefined>;
  override?: GatewayOverride;
}): Promise<{
  stream: ReadableStream<Uint8Array>;
  servedModel: string;
  routedVia: string;
  fallbackTrail: string;
  isDemoFallback: boolean;
}> {
  const candidates = buildCandidates(params.model, params.env, params.override);
  const trail: string[] = [];

  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(candidate.extraHeaders || {}),
      };
      if (candidate.apiKey && candidate.apiKey !== 'no-key') {
        headers['Authorization'] = `Bearer ${candidate.apiKey}`;
      }

      const upstreamRes = await fetch(`${candidate.baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: candidate.model,
          messages: params.messages,
          stream: true,
          temperature: params.temperature ?? 0.7,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (upstreamRes.ok && upstreamRes.body) {
        const resolvedSubModel =
          upstreamRes.headers.get('x-kilo-resolved-model') || candidate.model;
        const upstreamRouted =
          upstreamRes.headers.get('x-routed-via') ||
          `${candidate.provider}/${resolvedSubModel}`;
        const upstreamTrail =
          upstreamRes.headers.get('x-fallback-trail') || trail.join(',');
        return {
          stream: upstreamRes.body,
          servedModel: resolvedSubModel,
          routedVia: upstreamRouted,
          fallbackTrail: upstreamTrail,
          isDemoFallback: false,
        };
      }

      trail.push(`${candidate.provider}(${candidate.model}):http_${upstreamRes.status}`);
    } catch (err) {
      clearTimeout(timer);
      const reason = err instanceof Error ? err.name || 'network_err' : 'error';
      trail.push(`${candidate.provider}:${reason}`);
    }
  }

  const replyText = buildOfflineFallbackReply(params.model, params.messages, trail);
  const encoder = new TextEncoder();
  const demoStream = new ReadableStream<Uint8Array>({
    start(controller) {
      const payload = JSON.stringify({
        id: `chatcmpl-offline-${Date.now()}`,
        object: 'chat.completion.chunk',
        model: params.model,
        choices: [{ index: 0, delta: { content: replyText }, finish_reason: 'stop' }],
      });
      controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });

  return {
    stream: demoStream,
    servedModel: params.model,
    routedVia: 'offline/fallback',
    fallbackTrail: trail.join(','),
    isDemoFallback: true,
  };
}

export async function getGatewayStatus(
  env: Record<string, string | undefined>,
  override?: GatewayOverride
) {
  const freellmUrl = cleanBaseUrl(
    override?.freellmapiUrl || env.FREELLMAPI_BASE_URL || ''
  );
  const configuredProviders: string[] = [];
  if (freellmUrl) configuredProviders.push('freellmapi');
  if (override?.providerKeys?.groq || env.GROQ_API_KEY) configuredProviders.push('groq');
  if (override?.providerKeys?.gemini || env.GEMINI_API_KEY || env.GOOGLE_API_KEY)
    configuredProviders.push('gemini');
  if (override?.providerKeys?.cerebras || env.CEREBRAS_API_KEY)
    configuredProviders.push('cerebras');
  if (override?.providerKeys?.openrouter || env.OPENROUTER_API_KEY)
    configuredProviders.push('openrouter');
  if (override?.providerKeys?.mistral || env.MISTRAL_API_KEY)
    configuredProviders.push('mistral');
  if (override?.providerKeys?.huggingface || env.HF_TOKEN || env.HUGGINGFACE_API_KEY)
    configuredProviders.push('huggingface');

  let freellmapiModels: Array<{ id: string; owned_by?: string; execution_status?: string }> = [];
  let freellmapiReachable = false;

  if (freellmUrl) {
    try {
      const headers: Record<string, string> = {};
      const key = (override?.freellmapiKey || env.FREELLMAPI_API_KEY || '').trim();
      if (key) headers['Authorization'] = `Bearer ${key}`;
      const res = await fetch(`${freellmUrl}/models?execution_status=ready`, {
        headers,
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ id: string; owned_by?: string; execution_status?: string }>;
        };
        freellmapiReachable = true;
        freellmapiModels = (data.data || []).slice(0, 60);
      }
    } catch {
      freellmapiReachable = false;
    }
  }

  // Build real active model cards from connected FreeLLMAPI catalog, configured provider keys, or live keyless pool!
  let activeModels: ActiveModelDescriptor[] = [];

  if (freellmapiReachable && freellmapiModels.length > 0) {
    const nonRouterRows = freellmapiModels.filter(
      (m) => !m.id.startsWith('auto') && m.id !== 'fusion' && !m.id.startsWith('claude-')
    );
    const picked = (nonRouterRows.length > 0 ? nonRouterRows : freellmapiModels).slice(0, 8);
    activeModels = picked.map((m, idx) => ({
      id: m.id,
      name: humanizeModelId(m.id),
      upstreamModelId: m.id,
      providerLabel: m.owned_by || 'FreeLLMAPI',
      costPerMessage: estimateTokenCost(m.id, idx),
      brand: inferBrand(m.id),
      tagline: `Live via FreeLLMAPI (${m.owned_by || 'ready'})`,
      supportsVision: /vl|vision|gemini|gpt-4|gemma-3/i.test(m.id),
    }));
  } else if (configuredProviders.length > 0) {
    if (configuredProviders.includes('groq')) {
      activeModels.push(
        {
          id: 'llama-3.3-70b-versatile',
          name: 'Llama 3.3 70B Versatile',
          upstreamModelId: 'llama-3.3-70b-versatile',
          providerLabel: 'Groq',
          costPerMessage: 12,
          brand: 'meta',
          tagline: 'Meta flagship 70B model running at ultra-high speed on Groq',
          supportsVision: false,
        },
        {
          id: 'qwen/qwen3-32b',
          name: 'Qwen3 32B',
          upstreamModelId: 'qwen/qwen3-32b',
          providerLabel: 'Groq',
          costPerMessage: 8,
          brand: 'qwen',
          tagline: 'Alibaba Qwen3 32B hybrid reasoning & coding model',
          supportsVision: false,
        },
        {
          id: 'moonshotai/kimi-k2-instruct',
          name: 'Kimi K2 Instruct',
          upstreamModelId: 'moonshotai/kimi-k2-instruct',
          providerLabel: 'Groq',
          costPerMessage: 8,
          brand: 'kimi',
          tagline: 'Moonshot Kimi K2 agentic coding & long-context model',
          supportsVision: false,
        }
      );
    }
    if (configuredProviders.includes('gemini')) {
      activeModels.push(
        {
          id: 'gemini-2.5-flash',
          name: 'Gemini 2.5 Flash',
          upstreamModelId: 'gemini-2.5-flash',
          providerLabel: 'Google',
          costPerMessage: 6,
          brand: 'google',
          tagline: 'Google multimodal reasoning & vision model',
          supportsVision: true,
        },
        {
          id: 'gemma-3-27b-it',
          name: 'Gemma 3 27B IT',
          upstreamModelId: 'gemma-3-27b-it',
          providerLabel: 'Google',
          costPerMessage: 4,
          brand: 'google',
          tagline: 'Google open-weights Gemma 3 27B instruction-tuned model',
          supportsVision: true,
        }
      );
    }
    if (configuredProviders.includes('cerebras') && activeModels.length < 4) {
      activeModels.push({
        id: 'llama-3.3-70b',
        name: 'Llama 3.3 70B',
        upstreamModelId: 'llama-3.3-70b',
        providerLabel: 'Cerebras',
        costPerMessage: 10,
        brand: 'meta',
        tagline: 'Wafer-scale Llama 3.3 70B inference on Cerebras',
        supportsVision: false,
      });
    }
    if (configuredProviders.includes('mistral') && activeModels.length < 4) {
      activeModels.push({
        id: 'mistral-small-latest',
        name: 'Mistral Small',
        upstreamModelId: 'mistral-small-latest',
        providerLabel: 'Mistral',
        costPerMessage: 6,
        brand: 'mistral',
        tagline: 'Mistral fast multilingual & coding assistant',
        supportsVision: false,
      });
    }
    // Fill remaining slots up to at least 4 with live keyless models so user always has 4+ real choices
    for (const km of KEYLESS_REAL_MODELS) {
      if (activeModels.length >= 6) break;
      if (!activeModels.some((m) => m.id === km.id)) {
        activeModels.push(km);
      }
    }
  } else {
    activeModels = KEYLESS_REAL_MODELS;
  }

  return {
    ok: true,
    mode: freellmapiReachable
      ? 'freellmapi-live'
      : configuredProviders.length > 0
        ? 'serverless-pool'
        : 'keyless-live',
    freellmapiUrl: freellmUrl || null,
    freellmapiReachable,
    configuredProviders,
    activeModels,
    freellmapiModels,
  };
}
