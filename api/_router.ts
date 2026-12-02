/**
 * Serverless FreeLLMAPI Gateway & Multi-Provider Failover Router
 *
 * Runs with ZERO paid servers:
 * - Deploys free to Vercel Serverless Functions (`api/*.ts`) or Cloudflare Pages
 * - Runs in-process inside Vite (`npm run dev`)
 * - Connects directly to any `tashfeenahmed/freellmapi` instance (`FREELLMAPI_BASE_URL`)
 *   OR routes directly across free-tier LLM providers (Groq, Google Gemini, Cerebras,
 *   OpenRouter :free, Mistral, HuggingFace, plus keyless free gateways) with automatic
 *   429/5xx failover — just like FreeLLMAPI!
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

export interface GatewayOverride {
  freellmapiUrl?: string;
  freellmapiKey?: string;
  providerKeys?: Partial<Record<ProviderId, string>>;
  modelOverrides?: Record<string, string>;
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

interface UpstreamCandidate {
  provider: ProviderId;
  label: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

const UI_MODEL_PROFILES: Record<
  string,
  {
    displayName: string;
    freellmapiStrategy: string;
    groq: string;
    gemini: string;
    openrouter: string;
    cerebras: string;
    mistral: string;
    huggingface: string;
    kilo: string;
    ovh: string;
  }
> = {
  'opus-5': {
    displayName: 'Opus 5',
    freellmapiStrategy: 'auto:smart',
    groq: 'llama-3.3-70b-versatile',
    gemini: 'gemini-2.5-flash',
    openrouter: 'nousresearch/hermes-3-llama-3.1-405b:free',
    cerebras: 'llama-3.3-70b',
    mistral: 'mistral-large-latest',
    huggingface: 'Qwen/Qwen2.5-72B-Instruct',
    kilo: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    ovh: 'Meta-Llama-3_3-70B-Instruct',
  },
  'qwen-4-8-27b': {
    displayName: 'Qwen 4.8 27B',
    freellmapiStrategy: 'auto:balanced',
    groq: 'qwen/qwen3-32b',
    gemini: 'gemini-2.5-flash',
    openrouter: 'qwen/qwen3-32b:free',
    cerebras: 'qwen-3-32b',
    mistral: 'mistral-small-latest',
    huggingface: 'Qwen/Qwen2.5-32B-Instruct',
    kilo: 'nvidia/nemotron-3.5-super-vl:free',
    ovh: 'Qwen2.5-32B-Instruct',
  },
  'kimi-k3-1': {
    displayName: 'Kimi K3.1',
    freellmapiStrategy: 'auto:smart',
    groq: 'moonshotai/kimi-k2-instruct',
    gemini: 'gemini-2.5-flash',
    openrouter: 'moonshotai/kimi-k2:free',
    cerebras: 'llama-3.3-70b',
    mistral: 'codestral-latest',
    huggingface: 'deepseek-ai/DeepSeek-R1-Distill-Qwen-32B',
    kilo: 'kilo-auto/free',
    ovh: 'Meta-Llama-3_3-70B-Instruct',
  },
  'gemma-4-12b': {
    displayName: 'Gemma 4 12B',
    freellmapiStrategy: 'auto:fast',
    groq: 'gemma2-9b-it',
    gemini: 'gemma-3-27b-it',
    openrouter: 'google/gemma-3-12b-it:free',
    cerebras: 'llama3.1-8b',
    mistral: 'open-mistral-nemo',
    huggingface: 'google/gemma-2-9b-it',
    kilo: 'nvidia/nemotron-3.5-lightning:free',
    ovh: 'Mistral-Nemo-Instruct-2407',
  },
  fusion: {
    displayName: 'FreeLLM Fusion',
    freellmapiStrategy: 'fusion',
    groq: 'llama-3.3-70b-versatile',
    gemini: 'gemini-2.5-flash',
    openrouter: 'openrouter/free',
    cerebras: 'llama-3.3-70b',
    mistral: 'mistral-large-latest',
    huggingface: 'Qwen/Qwen2.5-72B-Instruct',
    kilo: 'kilo-auto/free',
    ovh: 'Meta-Llama-3_3-70B-Instruct',
  },
};

function cleanBaseUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/v1') ? trimmed : `${trimmed}/v1`;
}

export function buildCandidates(
  requestedModel: string,
  env: Record<string, string | undefined>,
  override?: GatewayOverride
): UpstreamCandidate[] {
  const candidates: UpstreamCandidate[] = [];
  const profile = UI_MODEL_PROFILES[requestedModel] ?? UI_MODEL_PROFILES['opus-5'];
  const customMappedModel = override?.modelOverrides?.[requestedModel]?.trim();

  // 1. Primary FreeLLMAPI Router (Env or user-configured URL)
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
      model:
        customMappedModel ||
        (UI_MODEL_PROFILES[requestedModel]
          ? profile.freellmapiStrategy
          : requestedModel || 'auto'),
    });
  }

  // 2. Direct Free-Tier Provider Pool (Zero-server serverless mode!)
  const groqKey = (override?.providerKeys?.groq || env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    candidates.push({
      provider: 'groq',
      label: 'Groq Free Tier',
      baseUrl: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      model: customMappedModel || profile.groq,
    });
  }

  const geminiKey = (
    override?.providerKeys?.gemini ||
    env.GEMINI_API_KEY ||
    env.GOOGLE_API_KEY ||
    ''
  ).trim();
  if (geminiKey) {
    candidates.push({
      provider: 'gemini',
      label: 'Google AI Studio Free Tier',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      apiKey: geminiKey,
      model: customMappedModel || profile.gemini,
    });
  }

  const cerebrasKey = (
    override?.providerKeys?.cerebras ||
    env.CEREBRAS_API_KEY ||
    ''
  ).trim();
  if (cerebrasKey) {
    candidates.push({
      provider: 'cerebras',
      label: 'Cerebras Free Tier',
      baseUrl: 'https://api.cerebras.ai/v1',
      apiKey: cerebrasKey,
      model: customMappedModel || profile.cerebras,
    });
  }

  const openrouterKey = (
    override?.providerKeys?.openrouter ||
    env.OPENROUTER_API_KEY ||
    ''
  ).trim();
  if (openrouterKey) {
    candidates.push({
      provider: 'openrouter',
      label: 'OpenRouter Free Pool',
      baseUrl: 'https://openrouter.ai/api/v1',
      apiKey: openrouterKey,
      model: customMappedModel || profile.openrouter,
      extraHeaders: {
        'HTTP-Referer': 'https://aurachat.app',
        'X-Title': 'AuraChat (FreeLLMAPI)',
      },
    });
  }

  const mistralKey = (
    override?.providerKeys?.mistral ||
    env.MISTRAL_API_KEY ||
    ''
  ).trim();
  if (mistralKey) {
    candidates.push({
      provider: 'mistral',
      label: 'Mistral Free Tier',
      baseUrl: 'https://api.mistral.ai/v1',
      apiKey: mistralKey,
      model: customMappedModel || profile.mistral,
    });
  }

  const hfKey = (
    override?.providerKeys?.huggingface ||
    env.HF_TOKEN ||
    env.HUGGINGFACE_API_KEY ||
    ''
  ).trim();
  if (hfKey) {
    candidates.push({
      provider: 'huggingface',
      label: 'HuggingFace Router',
      baseUrl: 'https://router.huggingface.co/v1',
      apiKey: hfKey,
      model: customMappedModel || profile.huggingface,
    });
  }

  // 3. Keyless Free Endpoints (from FreeLLMAPI's built-in keyless provider catalog: Kilo Gateway & OVH AI)
  if (env.DISABLE_KEYLESS_FALLBACK !== 'true') {
    candidates.push({
      provider: 'kilo_keyless',
      label: 'Kilo Keyless Free Gateway',
      baseUrl: 'https://api.kilo.ai/api/gateway/v1',
      model: customMappedModel || profile.kilo,
    });
    candidates.push({
      provider: 'ovh_keyless',
      label: 'OVH Keyless Free Tier',
      baseUrl: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
      model: profile.ovh,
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

export function buildInteractiveDemoReply(
  requestedModel: string,
  messages: ChatMessage[],
  trail: string[]
): string {
  const profile = UI_MODEL_PROFILES[requestedModel] ?? UI_MODEL_PROFILES['opus-5'];
  const prompt = extractLastUserPrompt(messages).trim();
  const lower = prompt.toLowerCase();

  const gatewayNote =
    `\n\n---\n*⚡ **FreeLLMAPI Sandbox Preview (${profile.displayName})**: Outbound upstream calls were not reachable yet (${trail.length ? trail.join(' → ') : 'no upstream configured'}). Click **FreeLLMAPI Gateway** in the bottom-left sidebar to paste a free Groq / Gemini / OpenRouter key or connect your FreeLLMAPI URL for live 87-provider inference!*`;

  if (lower.includes('quantum')) {
    return (
      `### Quantum Computing — Explained Simply\n\n` +
      `Classical computers process information in **bits** (\`0\` or \`1\`). Quantum computers use **qubits**, which leverage two foundational quantum phenomena:\n\n` +
      `1. **Superposition** — A qubit can represent a linear combination of \`0\` and \`1\` simultaneously until measured, allowing $2^n$ states to evolve in parallel.\n` +
      `2. **Entanglement** — Qubits become correlated so measuring one immediately informs the state of its partner, enabling massive interference-based speedups.\n` +
      `3. **Quantum Interference** — Algorithms amplify the probability of correct answers while canceling out wrong paths (as in Shor's factoring and Grover's search algorithms).` +
      gatewayNote
    );
  }

  if (lower.includes('code') || lower.includes('python') || lower.includes('function') || lower.includes('react') || lower.includes('typescript')) {
    return (
      `Here is a clean, production-ready example tailored to your request:\n\n` +
      '```python\n' +
      'from dataclasses import dataclass\n' +
      'from typing import Iterable\n\n' +
      '@dataclass(frozen=True)\n' +
      'class TokenSummary:\n' +
      '    count: int\n' +
      '    mean: float\n' +
      '    peak: float\n\n' +
      'def summarize_metrics(values: Iterable[float]) -> TokenSummary:\n' +
      '    nums = [float(v) for v in values]\n' +
      '    if not nums:\n' +
      '        return TokenSummary(count=0, mean=0.0, peak=0.0)\n' +
      '    return TokenSummary(\n' +
      '        count=len(nums),\n' +
      '        mean=round(sum(nums) / len(nums), 2),\n' +
      '        peak=max(nums),\n' +
      '    )\n\n' +
      'print(summarize_metrics([12.5, 18.0, 24.5, 9.0]))\n' +
      '```\n\n' +
      `**Why this pattern works well:**\n` +
      `- Uses an immutable \`@dataclass(frozen=True)\` for predictable state\n` +
      `- Safely handles empty iterables without raising \`ZeroDivisionError\`` +
      gatewayNote
    );
  }

  if (lower.includes('blog') || lower.includes('marketing')) {
    return (
      `### Why Ad-Funded AI Is Unlocking Frontier Models for Everyone\n\n` +
      `For years, accessing top-tier reasoning and coding models meant juggling $20/month subscriptions across multiple labs. **Ad-funded token routing changes the equation:**\n\n` +
      `- **Zero subscription wall** — Watch a short sponsor clip or answer a 30-second pulse survey to top up tokens on demand.\n` +
      `- **Multi-model freedom** — Switch seamlessly between **Opus 5** for deep synthesis, **Qwen 4.8 27B** for multilingual reasoning, **Kimi K3.1** for long-context code, and **Gemma 4 12B** for fast everyday answers.\n` +
      `- **Resilient FreeLLMAPI routing** — Automatic provider failover keeps chats fast and available around the clock.` +
      gatewayNote
    );
  }

  if (lower.includes('analyze') || lower.includes('data')) {
    return (
      `### Structured Analysis Framework\n\n` +
      `Here is a crisp breakdown of how to evaluate your dataset for actionable signal:\n\n` +
      `- **1. Distribution & Outliers**: Inspect median vs. mean skew (p50 vs. p95) before fitting any trend lines.\n` +
      `- **2. Cohort Retention**: Group activity by acquisition week to separate organic habit loops from one-off spikes.\n` +
      `- **3. Unit Economics**: Track token cost per completed task alongside ad/survey reward yield to maintain sustainable margins.\n\n` +
      `Drop a \`.csv\` or \`.json\` file using the **paperclip icon** below and I'll analyze the exact rows for you!` +
      gatewayNote
    );
  }

  return (
    `### ${profile.displayName} Response\n\n` +
    `You asked: *"${prompt.slice(0, 180)}${prompt.length > 180 ? '...' : ''}"*\n\n` +
    `Here is a clear, structured breakdown:\n\n` +
    `- **Core Takeaway**: Breaking the goal into modular, testable milestones lets you iterate quickly without upfront infrastructure overhead.\n` +
    `- **Recommended Next Step**: Try attaching code/data files with the paperclip icon, switching models in the top bar to compare token costs, or opening **FreeLLMAPI Gateway** in the sidebar to link live upstream free-tier keys.` +
    gatewayNote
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
  routedVia: string;
  fallbackTrail: string;
  isDemoFallback: boolean;
}> {
  const candidates = buildCandidates(params.model, params.env, params.override);
  const trail: string[] = [];

  for (const candidate of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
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
          routedVia: upstreamRouted,
          fallbackTrail: upstreamTrail,
          isDemoFallback: false,
        };
      }

      trail.push(`${candidate.provider}:http_${upstreamRes.status}`);
    } catch (err) {
      clearTimeout(timer);
      const reason = err instanceof Error ? err.name || 'network_err' : 'error';
      trail.push(`${candidate.provider}:${reason}`);
    }
  }

  // Graceful SSE stream fallback so the UI always streams smoothly even offline
  const replyText = buildInteractiveDemoReply(params.model, params.messages, trail);
  const encoder = new TextEncoder();
  const words = replyText.split(/(?= )/);

  const demoStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (let i = 0; i < words.length; i += 2) {
        const chunkText = words.slice(i, i + 2).join('');
        const payload = JSON.stringify({
          id: `chatcmpl-demo-${Date.now()}`,
          object: 'chat.completion.chunk',
          choices: [{ index: 0, delta: { content: chunkText }, finish_reason: null }],
        });
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        await new Promise((r) => setTimeout(r, 18));
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });

  return {
    stream: demoStream,
    routedVia: 'sandbox/demo-preview',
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

  return {
    ok: true,
    mode: freellmapiReachable
      ? 'freellmapi-live'
      : configuredProviders.length > 0
        ? 'serverless-pool'
        : 'keyless-or-sandbox',
    freellmapiUrl: freellmUrl || null,
    freellmapiReachable,
    configuredProviders,
    freellmapiModels,
  };
}
