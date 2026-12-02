/**
 * Built-In Serverless FreeLLMAPI Router & Live Catalog Engine
 *
 * Pulls the official signed FreeLLMAPI catalog feed (`https://api.freellmapi.co/v1/latest` —
 * 478+ free models across 46+ platforms) directly inside Vercel Edge Functions so you
 * NEVER need a separate Docker container or paid Hugging Face / VPS plan!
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

export type ProviderId = string;

export interface GatewayOverride {
  freellmapiUrl?: string;
  freellmapiKey?: string;
  providerKeys?: Record<string, string | undefined>;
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
  intelligenceRank?: number;
}

interface ProviderSpec {
  name: string;
  baseUrl: string;
  keyless?: boolean;
  envVars: string[];
  extraHeaders?: Record<string, string>;
}

/**
 * Full FreeLLMAPI OpenAI-Compatible Chat Provider Registry
 * Sourced directly from tashfeenahmed/freellmapi/server/src/providers/
 */
export const FREELLM_PROVIDER_REGISTRY: Record<string, ProviderSpec> = {
  groq: {
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    envVars: ['GROQ_API_KEY'],
  },
  google: {
    name: 'Google AI Studio',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    envVars: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  },
  gemini: {
    name: 'Google AI Studio',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    envVars: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  },
  cerebras: {
    name: 'Cerebras',
    baseUrl: 'https://api.cerebras.ai/v1',
    envVars: ['CEREBRAS_API_KEY'],
  },
  openrouter: {
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    envVars: ['OPENROUTER_API_KEY'],
    extraHeaders: {
      'HTTP-Referer': 'https://aurachat.app',
      'X-Title': 'AuraChat (FreeLLMAPI)',
    },
  },
  nvidia: {
    name: 'NVIDIA NIM',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    envVars: ['NVIDIA_API_KEY'],
  },
  mistral: {
    name: 'Mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    envVars: ['MISTRAL_API_KEY'],
  },
  cohere: {
    name: 'Cohere',
    baseUrl: 'https://api.cohere.ai/compatibility/v1',
    envVars: ['COHERE_API_KEY'],
  },
  huggingface: {
    name: 'HuggingFace',
    baseUrl: 'https://router.huggingface.co/v1',
    envVars: ['HF_TOKEN', 'HUGGINGFACE_API_KEY'],
  },
  zhipu: {
    name: 'Z.ai (Zhipu)',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    envVars: ['ZHIPU_API_KEY', 'ZAI_API_KEY'],
  },
  pollinations: {
    name: 'Pollinations',
    baseUrl: 'https://gen.pollinations.ai/v1',
    envVars: ['POLLINATIONS_API_KEY'],
  },
  routeway: {
    name: 'Routeway',
    baseUrl: 'https://api.routeway.ai/v1',
    envVars: ['ROUTEWAY_API_KEY'],
    extraHeaders: { 'User-Agent': 'Mozilla/5.0 FreeLLMAPI/1.0' },
  },
  bazaarlink: {
    name: 'BazaarLink',
    baseUrl: 'https://bazaarlink.ai/api/v1',
    envVars: ['BAZAARLINK_API_KEY'],
  },
  aion: {
    name: 'Aion Labs',
    baseUrl: 'https://api.aionlabs.ai/v1',
    envVars: ['AION_API_KEY'],
  },
  requesty: {
    name: 'Requesty',
    baseUrl: 'https://router.requesty.ai/v1',
    envVars: ['REQUESTY_API_KEY'],
  },
  sealion: {
    name: 'SEA-LION',
    baseUrl: 'https://api.sea-lion.ai/v1',
    envVars: ['SEALION_API_KEY'],
  },
  unorouter: {
    name: 'UnoRouter',
    baseUrl: 'https://api.unorouter.com/v1',
    envVars: ['UNOROUTER_API_KEY'],
  },
  orcarouter: {
    name: 'OrcaRouter',
    baseUrl: 'https://api.orcarouter.ai/v1',
    envVars: ['ORCAROUTER_API_KEY'],
  },
  typhoon: {
    name: 'Typhoon',
    baseUrl: 'https://api.opentyphoon.ai/v1',
    envVars: ['TYPHOON_API_KEY'],
  },
  agnes: {
    name: 'Agnes AI',
    baseUrl: 'https://apihub.agnes-ai.com/v1',
    envVars: ['AGNES_API_KEY'],
  },
  airforce: {
    name: 'Api.Airforce',
    baseUrl: 'https://api.airforce/v1',
    envVars: ['AIRFORCE_API_KEY'],
  },
  electronhub: {
    name: 'ElectronHub',
    baseUrl: 'https://api.electronhub.ai/v1',
    envVars: ['ELECTRONHUB_API_KEY'],
  },
  siliconflow: {
    name: 'SiliconFlow',
    baseUrl: 'https://api.siliconflow.com/v1',
    envVars: ['SILICONFLOW_API_KEY'],
  },
  ollama: {
    name: 'Ollama Cloud',
    baseUrl: 'https://ollama.com/v1',
    envVars: ['OLLAMA_API_KEY'],
  },
  llm7: {
    name: 'LLM7',
    baseUrl: 'https://api.llm7.io/v1',
    envVars: ['LLM7_API_KEY'],
  },
  anyapi: {
    name: 'AnyAPI',
    baseUrl: 'https://api.anyapi.ai/v1',
    envVars: ['ANYAPI_API_KEY'],
  },
  powertokens: {
    name: 'PowerTokens',
    baseUrl: 'https://api.powertokens.ai/v1',
    envVars: ['POWERTOKENS_API_KEY'],
  },
  tokenreply: {
    name: 'TokenReply',
    baseUrl: 'https://api.tokenreply.com/v1',
    envVars: ['TOKENREPLY_API_KEY'],
  },
  cheapllm: {
    name: 'cheapllm.shop',
    baseUrl: 'https://cheapllm.shop/v1',
    envVars: ['CHEAPLLM_API_KEY'],
  },
  navy: {
    name: 'NavyAI',
    baseUrl: 'https://api.navy/v1',
    envVars: ['NAVY_API_KEY'],
    extraHeaders: { 'User-Agent': 'FreeLLMAPI/1.0' },
  },
  nara: {
    name: 'NaraRouter',
    baseUrl: 'https://router.bynara.id/v1',
    envVars: ['NARA_API_KEY'],
  },
  radeon: {
    name: 'AMD Radeon Cloud',
    baseUrl: 'https://developer.amd.com.cn/radeon/api/v1',
    envVars: ['RADEON_API_KEY'],
  },
  plugsky: {
    name: 'Plugsky',
    baseUrl: 'https://plugsky.com/v1',
    envVars: ['PLUGSKY_API_KEY'],
  },
  kenari: {
    name: 'Kenari',
    baseUrl: 'https://kenari.id/v1',
    envVars: ['KENARI_API_KEY'],
  },
  kiosapi: {
    name: 'KiosAPI',
    baseUrl: 'https://api.kiosapi.id/v1',
    envVars: ['KIOSAPI_API_KEY'],
  },
  aclide: {
    name: 'Aclide',
    baseUrl: 'https://aclide.com/v1',
    envVars: ['ACLIDE_API_KEY'],
  },
  router9: {
    name: 'Router9',
    baseUrl: 'https://api.router9.com/v1',
    envVars: ['ROUTER9_API_KEY'],
  },
  septor: {
    name: 'Septor Labs',
    baseUrl: 'https://api.septorlabs.com/v1',
    envVars: ['SEPTOR_API_KEY'],
  },
  waterfall: {
    name: 'Waterfall',
    baseUrl: 'https://api.getwaterfall.org/v1',
    envVars: ['WATERFALL_API_KEY'],
  },
  logfare: {
    name: 'Logfare',
    baseUrl: 'https://logfare.ai/v1',
    envVars: ['LOGFARE_API_KEY'],
  },
  llmtr: {
    name: 'LLMTR',
    baseUrl: 'https://llmtr.com/v1',
    envVars: ['LLMTR_API_KEY'],
  },
  jamai: {
    name: 'JamAI',
    baseUrl: 'https://api.jamaibase.com/api/v1',
    envVars: ['JAMAI_API_KEY'],
  },
  moondream: {
    name: 'Moondream',
    baseUrl: 'https://api.moondream.ai/v1',
    envVars: ['MOONDREAM_API_KEY'],
  },
  // Keyless FreeLLMAPI providers (work immediately with 0 keys!)
  kilo: {
    name: 'Kilo Gateway',
    baseUrl: 'https://api.kilo.ai/api/gateway/v1',
    keyless: true,
    envVars: ['KILO_API_KEY'],
  },
  ovh: {
    name: 'OVH AI Endpoints',
    baseUrl: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
    keyless: true,
    envVars: ['OVH_API_KEY'],
  },
};

interface CatalogModelRow {
  platform: string;
  modelId: string;
  displayName: string;
  intelligenceRank?: number;
  speedRank?: number;
  enabled?: boolean;
  supportsVision?: boolean;
  monthlyTokenBudget?: string;
}

let cachedCatalog: { fetchedAt: number; models: CatalogModelRow[] } | null = null;
const CATALOG_TTL_MS = 30 * 60 * 1000; // 30 minutes in-memory edge cache

async function fetchLiveFreeLLMCatalog(): Promise<CatalogModelRow[]> {
  if (cachedCatalog && Date.now() - cachedCatalog.fetchedAt < CATALOG_TTL_MS) {
    return cachedCatalog.models;
  }
  try {
    const res = await fetch('https://api.freellmapi.co/v1/latest', {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as { models?: CatalogModelRow[] };
      if (Array.isArray(data.models) && data.models.length > 0) {
        const enabled = data.models.filter((m) => m.enabled !== false);
        cachedCatalog = { fetchedAt: Date.now(), models: enabled };
        return enabled;
      }
    }
  } catch {
    // Fallback to built-in verified keyless models if catalog CDN is momentarily unreachable
  }
  return [];
}

interface UpstreamCandidate {
  provider: string;
  label: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

const KEYLESS_VERIFIED_DEFAULTS: ActiveModelDescriptor[] = [
  {
    id: 'kilo::nvidia/nemotron-3.5-super-vl:free',
    name: 'Nemotron 3.5 Super VL',
    upstreamModelId: 'nvidia/nemotron-3.5-super-vl:free',
    providerLabel: 'NVIDIA (Kilo Free)',
    costPerMessage: 12,
    brand: 'nvidia',
    tagline: 'Multimodal vision-language flagship & deep reasoning',
    supportsVision: true,
    intelligenceRank: 50,
  },
  {
    id: 'kilo::nvidia/nemotron-3.5-lightning:free',
    name: 'Nemotron 3.5 Lightning',
    upstreamModelId: 'nvidia/nemotron-3.5-lightning:free',
    providerLabel: 'NVIDIA (Kilo Free)',
    costPerMessage: 4,
    brand: 'nvidia',
    tagline: 'Low-latency everyday chat at the lowest token cost',
    supportsVision: false,
    intelligenceRank: 81,
  },
  {
    id: 'kilo::nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    name: 'Nemotron 3 Nano 30B',
    upstreamModelId: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    providerLabel: 'NVIDIA (Kilo Free)',
    costPerMessage: 8,
    brand: 'nvidia',
    tagline: '30B MoE reasoning model for coding, math & analysis',
    supportsVision: false,
    intelligenceRank: 89,
  },
  {
    id: 'kilo::baidu/ernie-5.5-flash-preview:free',
    name: 'ERNIE 5.5 Flash',
    upstreamModelId: 'baidu/ernie-5.5-flash-preview:free',
    providerLabel: 'Baidu (Kilo Free)',
    costPerMessage: 6,
    brand: 'baidu',
    tagline: 'Fast, articulate multilingual writing & structured synthesis',
    supportsVision: false,
    intelligenceRank: 110,
  },
  {
    id: 'kilo::recursive/flint-v1.0:free',
    name: 'Recursive Flint v1.0',
    upstreamModelId: 'recursive/flint-v1.0:free',
    providerLabel: 'Recursive (Kilo Free)',
    costPerMessage: 6,
    brand: 'router',
    tagline: 'Compact general-purpose reasoning & creative assistant',
    supportsVision: false,
    intelligenceRank: 140,
  },
  {
    id: 'kilo::liquid/lfm-3-1.7b:free',
    name: 'Liquid LFM 3 1.7B',
    upstreamModelId: 'liquid/lfm-3-1.7b:free',
    providerLabel: 'LiquidAI (Kilo Free)',
    costPerMessage: 4,
    brand: 'router',
    tagline: 'Ultra-fast 1.7B liquid foundation model for instant replies',
    supportsVision: false,
    intelligenceRank: 180,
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
  const parts = rawId.replace(/:free$/i, '').split('/');
  const leaf = parts[parts.length - 1] || rawId;
  return leaf
    .split(/[-_]+/)
    .map((w) => {
      if (/^\d+(\.\d+)?[bBkKmM]?$/.test(w)) return w.toUpperCase();
      if (/^(vl|it|moe|omni|ai|llm|r1|v2|v3|k2|gpt|oss)$/i.test(w))
        return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

function estimateTokenCost(modelId: string, idx: number): number {
  const lower = modelId.toLowerCase();
  if (
    lower.includes('397b') ||
    lower.includes('550b') ||
    lower.includes('405b') ||
    lower.includes('120b') ||
    lower.includes('70b') ||
    lower.includes('72b') ||
    lower.includes('pro') ||
    lower.includes('large') ||
    lower.includes('super')
  ) {
    return 12;
  }
  if (
    lower.includes('32b') ||
    lower.includes('30b') ||
    lower.includes('27b') ||
    lower.includes('24b') ||
    lower.includes('kimi')
  ) {
    return 8;
  }
  if (lower.includes('flash') && !lower.includes('lightning')) {
    return 6;
  }
  if (
    lower.includes('8b') ||
    lower.includes('9b') ||
    lower.includes('12b') ||
    lower.includes('lightning') ||
    lower.includes('small')
  ) {
    return 4;
  }
  return [12, 8, 6, 4][idx % 4];
}

function resolveConfiguredProviderKeys(
  env: Record<string, string | undefined>,
  override?: GatewayOverride
): Map<string, string> {
  const keys = new Map<string, string>();

  // Optional single JSON secret: FREELLM_KEYS_JSON='{"groq":"gsk_...","google":"AIza...","routeway":"..."}'
  if (env.FREELLM_KEYS_JSON) {
    try {
      const parsed = JSON.parse(env.FREELLM_KEYS_JSON) as Record<string, string>;
      for (const [platform, val] of Object.entries(parsed)) {
        if (typeof val === 'string' && val.trim()) {
          keys.set(platform.toLowerCase(), val.trim());
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  for (const [platform, spec] of Object.entries(FREELLM_PROVIDER_REGISTRY)) {
    for (const envName of spec.envVars) {
      const val = env[envName]?.trim();
      if (val) {
        keys.set(platform, val);
        break;
      }
    }
  }

  if (override?.providerKeys) {
    for (const [platform, val] of Object.entries(override.providerKeys)) {
      if (typeof val === 'string' && val.trim()) {
        keys.set(platform.toLowerCase(), val.trim());
      }
    }
  }

  // Normalize google <-> gemini alias so FreeLLMAPI's `google` catalog platform matches GEMINI_API_KEY
  if (keys.has('gemini') && !keys.has('google')) {
    keys.set('google', keys.get('gemini')!);
  }
  if (keys.has('google') && !keys.has('gemini')) {
    keys.set('gemini', keys.get('google')!);
  }

  return keys;
}

export async function buildCandidates(
  requestedModel: string,
  env: Record<string, string | undefined>,
  override?: GatewayOverride
): Promise<UpstreamCandidate[]> {
  const candidates: UpstreamCandidate[] = [];
  const rawSelection =
    override?.modelOverrides?.[requestedModel]?.trim() ||
    requestedModel ||
    'nvidia/nemotron-3.5-super-vl:free';

  // Support optional "platform::modelId" scoped IDs from the live FreeLLMAPI catalog
  let preferredPlatform: string | null = null;
  let targetModel = rawSelection;
  if (rawSelection.includes('::')) {
    const [plat, mod] = rawSelection.split('::');
    preferredPlatform = plat;
    targetModel = mod;
  }

  // 1. Optional external FreeLLMAPI instance (if FREELLMAPI_BASE_URL is set)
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

  const keyMap = resolveConfiguredProviderKeys(env, override);
  const catalog = await fetchLiveFreeLLMCatalog();

  // 2. Exact preferred platform first (if user picked a specific platform::modelId card)
  if (preferredPlatform && FREELLM_PROVIDER_REGISTRY[preferredPlatform]) {
    const spec = FREELLM_PROVIDER_REGISTRY[preferredPlatform];
    const key = keyMap.get(preferredPlatform);
    if (key || spec.keyless) {
      candidates.push({
        provider: preferredPlatform,
        label: spec.name,
        baseUrl: spec.baseUrl,
        apiKey: key,
        model: targetModel,
        extraHeaders: spec.extraHeaders,
      });
    }
  }

  // 3. Any other configured/keyless platform in the FreeLLMAPI catalog that serves this exact modelId
  for (const row of catalog) {
    if (row.modelId === targetModel && row.platform !== preferredPlatform) {
      const spec = FREELLM_PROVIDER_REGISTRY[row.platform];
      const key = keyMap.get(row.platform);
      if (spec && (key || spec.keyless)) {
        candidates.push({
          provider: row.platform,
          label: spec.name,
          baseUrl: spec.baseUrl,
          apiKey: key,
          model: row.modelId,
          extraHeaders: spec.extraHeaders,
        });
      }
    }
  }

  // 4. Smart Failover Chain across all configured providers' top-ranked catalog models
  for (const [platform, apiKey] of keyMap.entries()) {
    if (platform === 'gemini') continue; // covered by 'google'
    const spec = FREELLM_PROVIDER_REGISTRY[platform];
    if (!spec) continue;

    const bestCatalogRow = catalog
      .filter((m) => m.platform === platform)
      .sort((a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999))[0];

    const fallbackModel =
      bestCatalogRow?.modelId ||
      (platform === 'groq'
        ? 'llama-3.3-70b-versatile'
        : platform === 'google'
          ? 'gemini-2.5-flash'
          : platform === 'cerebras'
            ? 'llama-3.3-70b'
            : platform === 'openrouter'
              ? 'openrouter/free'
              : targetModel);

    if (!candidates.some((c) => c.provider === platform && c.model === fallbackModel)) {
      candidates.push({
        provider: platform,
        label: spec.name,
        baseUrl: spec.baseUrl,
        apiKey,
        model: fallbackModel,
        extraHeaders: spec.extraHeaders,
      });
    }
  }

  // 5. Keyless FreeLLMAPI Failover Pool (Kilo Gateway + OVH AI Endpoints)
  if (env.DISABLE_KEYLESS_FALLBACK !== 'true') {
    const kiloModel =
      targetModel.endsWith(':free') || targetModel === 'kilo-auto/free'
        ? targetModel
        : 'nvidia/nemotron-3.5-super-vl:free';

    if (!candidates.some((c) => c.provider === 'kilo' && c.model === kiloModel)) {
      candidates.push({
        provider: 'kilo',
        label: 'Kilo Gateway',
        baseUrl: FREELLM_PROVIDER_REGISTRY.kilo.baseUrl,
        model: kiloModel,
      });
    }

    if (kiloModel !== 'kilo-auto/free') {
      candidates.push({
        provider: 'kilo',
        label: 'Kilo Auto Failover',
        baseUrl: FREELLM_PROVIDER_REGISTRY.kilo.baseUrl,
        model: 'kilo-auto/free',
      });
    }

    if (!candidates.some((c) => c.provider === 'ovh')) {
      candidates.push({
        provider: 'ovh',
        label: 'OVH AI Endpoints',
        baseUrl: FREELLM_PROVIDER_REGISTRY.ovh.baseUrl,
        model: 'Meta-Llama-3_3-70B-Instruct',
      });
    }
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
  const candidates = await buildCandidates(params.model, params.env, params.override);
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

  const prompt = extractLastUserPrompt(params.messages).trim();
  const replyText =
    `### Router Notice\n\n` +
    `All configured FreeLLMAPI endpoints returned temporary errors (${trail.join(' → ') || 'offline'}).\n\n` +
    `Prompt: *"${prompt.slice(0, 140)}"*`;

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
  const keyMap = resolveConfiguredProviderKeys(env, override);
  const configuredProviders = [...new Set([...keyMap.keys()].filter((k) => k !== 'gemini'))];
  if (freellmUrl) configuredProviders.unshift('freellmapi');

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
        freellmapiModels = (data.data || []).slice(0, 80);
      }
    } catch {
      freellmapiReachable = false;
    }
  }

  let activeModels: ActiveModelDescriptor[] = [];
  const catalog = await fetchLiveFreeLLMCatalog();

  // Helper: look up intelligenceRank & displayName from FreeLLMAPI catalog
  const catalogByModelId = new Map<string, CatalogModelRow>();
  for (const row of catalog) {
    const existing = catalogByModelId.get(row.modelId);
    if (!existing || (row.intelligenceRank ?? 999) < (existing.intelligenceRank ?? 999)) {
      catalogByModelId.set(row.modelId, row);
    }
  }

  if (freellmapiReachable && freellmapiModels.length > 0) {
    const nonRouter = freellmapiModels.filter(
      (m) => !m.id.startsWith('auto') && m.id !== 'fusion' && !m.id.startsWith('claude-')
    );
    const list = nonRouter.length > 0 ? nonRouter : freellmapiModels;
    activeModels = list.map((m, idx) => {
      const cat = catalogByModelId.get(m.id);
      const rank = cat?.intelligenceRank ?? 500 + idx;
      const cleanName = cat?.displayName
        ? cat.displayName.replace(/\s*\([^)]*\)\s*$/, '').trim()
        : humanizeModelId(m.id);
      return {
        id: m.id,
        name: cleanName,
        upstreamModelId: m.id,
        providerLabel: m.owned_by || cat?.platform || 'FreeLLMAPI',
        costPerMessage: estimateTokenCost(m.id, idx),
        brand: inferBrand(m.id),
        tagline: `Live via FreeLLMAPI (${m.owned_by || 'ready'})`,
        supportsVision: cat?.supportsVision ?? /vl|vision|gemini|gpt-4|gemma-3/i.test(m.id),
        intelligenceRank: rank,
      };
    });
    activeModels.sort(
      (a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999)
    );
  } else if (keyMap.size > 0) {
    const matched = catalog
      .filter((row) => keyMap.has(row.platform) && FREELLM_PROVIDER_REGISTRY[row.platform])
      .sort((a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999));

    const seenKeys = new Set<string>();
    for (const row of matched) {
      const dedupeKey = `${row.platform}::${row.modelId}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const cleanName = row.displayName.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const spec = FREELLM_PROVIDER_REGISTRY[row.platform];
      activeModels.push({
        id: dedupeKey,
        name: cleanName || humanizeModelId(row.modelId),
        upstreamModelId: row.modelId,
        providerLabel: spec.name,
        costPerMessage: estimateTokenCost(row.modelId, activeModels.length),
        brand: inferBrand(row.modelId),
        tagline: `${spec.name} • ${row.monthlyTokenBudget || 'Free Tier'}`,
        supportsVision: Boolean(row.supportsVision),
        intelligenceRank: row.intelligenceRank ?? 999,
      });
    }

    for (const km of KEYLESS_VERIFIED_DEFAULTS) {
      if (!activeModels.some((m) => m.upstreamModelId === km.upstreamModelId)) {
        const cat = catalogByModelId.get(km.upstreamModelId);
        activeModels.push({
          ...km,
          intelligenceRank: cat?.intelligenceRank ?? 350,
        });
      }
    }
    activeModels.sort(
      (a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999)
    );
  } else {
    // Keyless mode: pull live Kilo keyless models from FreeLLMAPI catalog + verified live Kilo models
    // (OVH anonymous has a 1 req/year IP limit on shared cloud IPs, so skip OVH unless keyed)
    const keylessCatalog = catalog
      .filter(
        (row) =>
          row.platform === 'kilo' &&
          !row.modelId.toLowerCase().includes('guard') &&
          !row.modelId.toLowerCase().includes('tts') &&
          !row.modelId.toLowerCase().includes('whisper') &&
          row.modelId !== 'kilo-auto/free' &&
          row.modelId !== 'openrouter/free' &&
          row.modelId !== 'nvidia/nemotron-3-ultra-550b-a55b:free'
      )
      .sort((a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999));

    const seenIds = new Set<string>();
    for (const row of keylessCatalog) {
      if (seenIds.has(row.modelId)) continue;
      seenIds.add(row.modelId);
      const cleanName = row.displayName.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const spec = FREELLM_PROVIDER_REGISTRY[row.platform];
      activeModels.push({
        id: `${row.platform}::${row.modelId}`,
        name: cleanName || humanizeModelId(row.modelId),
        upstreamModelId: row.modelId,
        providerLabel: spec?.name || row.platform,
        costPerMessage: estimateTokenCost(row.modelId, activeModels.length),
        brand: inferBrand(row.modelId),
        tagline: `${spec?.name || row.platform} • ${row.monthlyTokenBudget || 'Free Keyless'}`,
        supportsVision: Boolean(row.supportsVision),
        intelligenceRank: row.intelligenceRank ?? 999,
      });
    }

    for (const km of KEYLESS_VERIFIED_DEFAULTS) {
      if (!seenIds.has(km.upstreamModelId)) {
        seenIds.add(km.upstreamModelId);
        const cat = catalogByModelId.get(km.upstreamModelId);
        activeModels.push({
          ...km,
          intelligenceRank: cat?.intelligenceRank ?? km.intelligenceRank ?? 350,
        });
      }
    }

    activeModels.sort(
      (a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999)
    );
  }

  return {
    ok: true,
    mode: freellmapiReachable
      ? 'freellmapi-live'
      : keyMap.size > 0
        ? 'serverless-pool'
        : 'keyless-live',
    freellmapiUrl: freellmUrl || null,
    freellmapiReachable,
    configuredProviders,
    activeModels,
    freellmapiModels,
  };
}
