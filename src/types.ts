export type BrandKind =
  | 'nvidia'
  | 'meta'
  | 'qwen'
  | 'kimi'
  | 'google'
  | 'baidu'
  | 'mistral'
  | 'router';

export interface ModelOption {
  id: string;
  /** Real human-readable model name (e.g. "Nemotron 3.5 Super VL", "Llama 3.3 70B", "Gemini 2.5 Flash") */
  name: string;
  /** Exact technical upstream model ID (e.g. "nvidia/nemotron-3.5-super-vl:free", "llama-3.3-70b-versatile") */
  upstreamModelId: string;
  providerLabel: string;
  costPerMessage: number;
  brand: BrandKind;
  tagline: string;
  supportsVision: boolean;
  intelligenceRank?: number;
}

export interface Attachment {
  id: string;
  name: string;
  kind: 'image' | 'file';
  mimeType: string;
  /** Data URL for images, UTF-8 text content for code/text files */
  content: string;
  sizeLabel: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  modelId?: string;
  modelName?: string;
  servedModelId?: string;
  routedVia?: string;
  tokenCost?: number;
  attachments?: Attachment[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
  archived: boolean;
  modelId: string;
  messages: Message[];
}

export interface TokenLedgerEntry {
  id: string;
  label: string;
  delta: number;
  createdAt: number;
  source: 'welcome' | 'ad' | 'survey' | 'daily' | 'promo' | 'chat';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  isGuest: boolean;
  tokens: number;
  streakDays: number;
  lastDailyClaimDate: string | null;
  redeemedCodes: string[];
  ledger: TokenLedgerEntry[];
  createdAt: number;
}

export type ProviderKeyMap = {
  groq?: string;
  gemini?: string;
  openrouter?: string;
  cerebras?: string;
  mistral?: string;
  huggingface?: string;
};

export interface GatewaySettings {
  freellmapiUrl: string;
  freellmapiKey: string;
  directBrowserMode: boolean;
  providerKeys: ProviderKeyMap;
  modelOverrides: Record<string, string>;
}

export interface GatewayLiveStatus {
  ok: boolean;
  mode: 'freellmapi-live' | 'serverless-pool' | 'keyless-live';
  freellmapiUrl: string | null;
  freellmapiReachable: boolean;
  configuredProviders: string[];
  activeModels: ModelOption[];
  freellmapiModels: Array<{
    id: string;
    owned_by?: string;
    execution_status?: string;
  }>;
}
