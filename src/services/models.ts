import type { ModelOption } from '../types';

export const DEFAULT_MODELS: ModelOption[] = [
  {
    id: 'opus-5',
    name: 'Opus 5',
    costPerMessage: 12,
    brand: 'opus',
    tagline: 'Flagship deep reasoning, writing & complex coding',
    freellmapiRoute: 'auto:smart',
    supportsVision: true,
  },
  {
    id: 'qwen-4-8-27b',
    name: 'Qwen 4.8 27B',
    costPerMessage: 6,
    brand: 'qwen',
    tagline: 'Balanced multilingual reasoning, math & structured tasks',
    freellmapiRoute: 'auto:balanced',
    supportsVision: true,
  },
  {
    id: 'kimi-k3-1',
    name: 'Kimi K3.1',
    costPerMessage: 6,
    brand: 'kimi',
    tagline: 'Long-context document synthesis & agentic coding',
    freellmapiRoute: 'auto:smart',
    supportsVision: false,
  },
  {
    id: 'gemma-4-12b',
    name: 'Gemma 4 12B',
    costPerMessage: 4,
    brand: 'gemma',
    tagline: 'Ultra-fast everyday answers at the lowest token cost',
    freellmapiRoute: 'auto:fast',
    supportsVision: true,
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
