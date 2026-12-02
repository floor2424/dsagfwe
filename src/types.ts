export type BrandKind = 'opus' | 'qwen' | 'kimi' | 'gemma' | 'fusion';

export interface ModelOption {
  id: string;
  name: string;
  costPerMessage: number;
  brand: BrandKind;
  tagline: string;
  freellmapiRoute: string;
  supportsVision: boolean;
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
  mode: 'freellmapi-live' | 'serverless-pool' | 'keyless-or-sandbox';
  freellmapiUrl: string | null;
  freellmapiReachable: boolean;
  configuredProviders: string[];
  freellmapiModels: Array<{
    id: string;
    owned_by?: string;
    execution_status?: string;
  }>;
}
