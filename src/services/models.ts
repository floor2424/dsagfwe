import type { BrandKind, ModelOption } from '../types';

const KNOWN_MODEL_DISPLAY_NAMES: Record<string, string> = {
  'nvidia/nemotron-3.5-super-vl:free': 'Nemotron 3.5 Super VL',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free': 'Nemotron 3 Nano 30B',
  'baidu/ernie-5.5-flash-preview:free': 'ERNIE 5.5 Flash',
  'nvidia/nemotron-3.5-lightning:free': 'Nemotron 3.5 Lightning',
  'nvidia/nemotron-3-ultra-550b-a55b:free': 'Nemotron 3 Ultra 550B',
  'liquid/lfm-3-1.7b:free': 'Liquid LFM 3 1.7B',
  'kilo-auto/free': 'Kilo Auto (Free Router)',
  'openrouter/free': 'OpenRouter Free Router',
  'llama-3.3-70b-versatile': 'Llama 3.3 70B Versatile',
  'llama-3.3-70b': 'Llama 3.3 70B',
  'llama3.1-8b': 'Llama 3.1 8B',
  'qwen/qwen3-32b': 'Qwen3 32B',
  'qwen/qwen3-32b:free': 'Qwen3 32B',
  'qwen-3-32b': 'Qwen3 32B',
  'Qwen/Qwen2.5-72B-Instruct': 'Qwen 2.5 72B Instruct',
  'moonshotai/kimi-k2-instruct': 'Kimi K2 Instruct',
  'moonshotai/kimi-k2:free': 'Kimi K2',
  'gemini-2.5-flash': 'Gemini 2.5 Flash',
  'gemini-2.5-pro': 'Gemini 2.5 Pro',
  'gemma-3-27b-it': 'Gemma 3 27B IT',
  'google/gemma-3-12b-it:free': 'Gemma 3 12B IT',
  'gemma2-9b-it': 'Gemma 2 9B IT',
  'mistral-large-latest': 'Mistral Large',
  'mistral-small-latest': 'Mistral Small',
  'codestral-latest': 'Codestral',
  auto: 'FreeLLMAPI Auto Router',
  'auto:smart': 'FreeLLMAPI Smart Router',
  'auto:fast': 'FreeLLMAPI Fast Router',
  fusion: 'FreeLLMAPI Multi-Model Fusion',
};

export function formatRealModelName(rawModelId: string): string {
  const clean = rawModelId.trim();
  if (KNOWN_MODEL_DISPLAY_NAMES[clean]) {
    return KNOWN_MODEL_DISPLAY_NAMES[clean];
  }

  // Strip provider prefix (e.g. "nvidia/...", "kilo_keyless/nvidia/...") and ":free" suffix
  const parts = clean.replace(/:free$/i, '').split('/');
  const leaf = parts[parts.length - 1] || clean;

  return leaf
    .split(/[-_]+/)
    .map((word) => {
      if (/^\d+(\.\d+)?[bBkKmM]?$/.test(word)) return word.toUpperCase();
      if (/^(vl|it|moe|omni|ai|llm|r1|v2|v3|k2)$/i.test(word))
        return word.toUpperCase();
      if (word.toLowerCase() === 'qwen3') return 'Qwen3';
      if (word.toLowerCase() === 'llama3') return 'Llama 3';
      if (word.toLowerCase() === 'ernie') return 'ERNIE';
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function inferBrandFromModelId(modelId: string): BrandKind {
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

/**
 * Default real, live, zero-key models served out-of-the-box via FreeLLMAPI's
 * keyless gateway. Automatically replaced/augmented when a user connects their
 * own FreeLLMAPI instance or Groq / Gemini / OpenRouter / Cerebras keys!
 */
export const DEFAULT_MODELS: ModelOption[] = [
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

export const QUICK_PROMPTS = [
  {
    id: 'blog',
    label: 'Write a blog post',
    icon: 'pen' as const,
    prompt:
      'Write an engaging, well-structured blog post about how open routing and ad-supported models can democratize access to frontier AI.',
  },
  {
    id: 'code',
    label: 'Help with code',
    icon: 'code' as const,
    prompt:
      'Write a clean Python utility with dataclasses and type hints that summarizes numerical metrics (count, mean, peak) and handles edge cases.',
  },
  {
    id: 'data',
    label: 'Analyze data',
    icon: 'chart' as const,
    prompt:
      'Give me a practical step-by-step framework to analyze weekly user retention, token velocity, and outlier skew in a consumer SaaS dataset.',
  },
  {
    id: 'brainstorm',
    label: 'Brainstorm ideas',
    icon: 'bulb' as const,
    prompt:
      'Brainstorm 5 creative micro-SaaS or productivity features we could add to an ad-funded multi-model AI workspace.',
  },
];
