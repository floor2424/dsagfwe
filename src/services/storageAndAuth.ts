import type { Conversation, GatewaySettings, UserAccount } from '../types';

const ACCOUNTS_KEY = 'aurachat_accounts_v1';
const ACTIVE_USER_ID_KEY = 'aurachat_active_user_v1';
const CHATS_PREFIX = 'aurachat_chats_v1_';
const GATEWAY_KEY = 'aurachat_gateway_v1';

export const STARTER_TOKENS = 1250;

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`aurachat_salt_v1:${input}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-secure contexts
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Seeds the initial sidebar conversations matching the reference UI screenshot
 * ("Explain quantum computing", "Write a marketing plan", "Python data analysis help",
 * "Summarize this article", "Compare AI models") so new users can explore right away.
 */
export function createSeedConversations(): Conversation[] {
  const now = Date.now();
  const hour = 3600 * 1000;
  const yesterday = now - 28 * hour;

  return [
    {
      id: 'seed-quantum',
      title: 'Explain quantum computing',
      createdAt: now - 2 * hour,
      updatedAt: now - 2 * hour,
      favorite: true,
      archived: false,
      modelId: 'opus-5',
      messages: [
        {
          id: 'm-q1',
          role: 'user',
          content: 'Explain quantum computing in clear terms with practical examples.',
          createdAt: now - 2 * hour,
        },
        {
          id: 'm-q2',
          role: 'assistant',
          modelId: 'opus-5',
          modelName: 'Opus 5',
          routedVia: 'freellmapi/auto:smart',
          tokenCost: 12,
          createdAt: now - 2 * hour + 3000,
          content:
            `### Quantum Computing at a Glance\n\n` +
            `Traditional computers store data in **bits** (\`0\` or \`1\`). Quantum computers use **qubits**, unlocking three powerful properties:\n\n` +
            `- **Superposition**: A qubit exists in a weighted combination of \`0\` and \`1\` until measured.\n` +
            `- **Entanglement**: Linked qubits share quantum state instantaneously, letting $n$ qubits represent $2^n$ amplitudes simultaneously.\n` +
            `- **Interference**: Quantum gates amplify right answers (constructive interference) and cancel wrong paths.\n\n` +
            `**Where it shines**: Molecular drug simulation, cryptographic factoring, and combinatorial logistics optimization.`,
        },
      ],
    },
    {
      id: 'seed-marketing',
      title: 'Write a marketing plan',
      createdAt: now - 4 * hour,
      updatedAt: now - 4 * hour,
      favorite: false,
      archived: false,
      modelId: 'qwen-4-8-27b',
      messages: [
        {
          id: 'm-m1',
          role: 'user',
          content: 'Write a concise 30-day launch marketing plan for an ad-funded AI chat web app.',
          createdAt: now - 4 * hour,
        },
        {
          id: 'm-m2',
          role: 'assistant',
          modelId: 'qwen-4-8-27b',
          modelName: 'Qwen 4.8 27B',
          routedVia: 'freellmapi/qwen3-32b',
          tokenCost: 6,
          createdAt: now - 4 * hour + 2500,
          content:
            `### 30-Day Launch Plan — Ad-Funded AI Chat\n\n` +
            `1. **Week 1 (Community Seeding)**: Launch with 1,250 free starter tokens on Product Hunt, Hacker News, and Reddit \`r/LocalLLaMA\`.\n` +
            `2. **Week 2 (Creator Demos)**: Publish short side-by-side comparisons showing Opus 5, Qwen 4.8 27B, Kimi K3.1, and Gemma 4 12B answering real coding prompts for $0.\n` +
            `3. **Week 3 (Referral Flywheel)**: Reward invite codes with +150 bonus tokens per friend.\n` +
            `4. **Week 4 (Sponsor Direct Deals)**: Pair developer-tool sponsors with high-intent coding sessions for higher eCPM token yields.`,
        },
      ],
    },
    {
      id: 'seed-python',
      title: 'Python data analysis help',
      createdAt: now - 6 * hour,
      updatedAt: now - 6 * hour,
      favorite: false,
      archived: false,
      modelId: 'kimi-k3-1',
      messages: [
        {
          id: 'm-p1',
          role: 'user',
          content: 'How do I group a CSV by date and compute rolling 7-day averages in Python?',
          createdAt: now - 6 * hour,
        },
        {
          id: 'm-p2',
          role: 'assistant',
          modelId: 'kimi-k3-1',
          modelName: 'Kimi K3.1',
          routedVia: 'freellmapi/kimi-k2-instruct',
          tokenCost: 6,
          createdAt: now - 6 * hour + 2000,
          content:
            `Use \`pandas\` with \`resample('D')\` and \`.rolling(7)\`:\n\n` +
            '```python\n' +
            'import pandas as pd\n\n' +
            "df = pd.read_csv('events.csv', parse_dates=['created_at'])\n" +
            'daily = (\n' +
            "    df.set_index('created_at')\n" +
            "      .resample('D')['tokens_used']\n" +
            '      .sum()\n' +
            '      .to_frame()\n' +
            ')\n' +
            "daily['rolling_7d_avg'] = daily['tokens_used'].rolling(7, min_periods=1).mean().round(2)\n" +
            'print(daily.tail())\n' +
            '```',
        },
      ],
    },
    {
      id: 'seed-summarize',
      title: 'Summarize this article',
      createdAt: yesterday,
      updatedAt: yesterday,
      favorite: false,
      archived: false,
      modelId: 'gemma-4-12b',
      messages: [
        {
          id: 'm-s1',
          role: 'user',
          content: 'Summarize why stacking multiple free LLM tiers increases reliability.',
          createdAt: yesterday,
        },
        {
          id: 'm-s2',
          role: 'assistant',
          modelId: 'gemma-4-12b',
          modelName: 'Gemma 4 12B',
          routedVia: 'freellmapi/gemma-3-27b-it',
          tokenCost: 4,
          createdAt: yesterday + 1800,
          content:
            `**Key Summary:**\n\n` +
            `- Individual free API tiers have tight per-minute caps, but combining dozens of providers yields billions of monthly tokens.\n` +
            `- Smart routing automatically shifts traffic away from ` +
            '`429` rate-limited endpoints so chats remain fast without manual key switching.',
        },
      ],
    },
    {
      id: 'seed-compare',
      title: 'Compare AI models',
      createdAt: yesterday - 3 * hour,
      updatedAt: yesterday - 3 * hour,
      favorite: true,
      archived: false,
      modelId: 'opus-5',
      messages: [
        {
          id: 'm-c1',
          role: 'user',
          content: 'Compare Opus 5, Qwen 4.8 27B, Kimi K3.1, and Gemma 4 12B.',
          createdAt: yesterday - 3 * hour,
        },
        {
          id: 'm-c2',
          role: 'assistant',
          modelId: 'opus-5',
          modelName: 'Opus 5',
          routedVia: 'freellmapi/auto:smart',
          tokenCost: 12,
          createdAt: yesterday - 3 * hour + 2200,
          content:
            `- **Opus 5 (12 tokens/msg)**: Best for nuanced architecture, long-form writing, and multi-step synthesis.\n` +
            `- **Qwen 4.8 27B (6 tokens/msg)**: High-efficiency powerhouse for math, structured JSON, and multilingual tasks.\n` +
            `- **Kimi K3.1 (6 tokens/msg)**: Excels at long-context codebases and technical research.\n` +
            `- **Gemma 4 12B (4 tokens/msg)**: Snappy, lightweight model ideal for quick Q&A while conserving tokens.`,
        },
      ],
    },
  ];
}

function readAllAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllAccounts(accounts: UserAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getOrInitActiveAccount(): UserAccount {
  const accounts = readAllAccounts();
  const activeId = localStorage.getItem(ACTIVE_USER_ID_KEY);
  if (activeId) {
    const found = accounts.find((a) => a.id === activeId);
    if (found) return found;
  }
  if (accounts.length > 0) {
    localStorage.setItem(ACTIVE_USER_ID_KEY, accounts[0].id);
    return accounts[0];
  }

  // Create default starter guest account with 1,250 Tokens (matching image.png!)
  const guest: UserAccount = {
    id: 'guest-default',
    name: 'Guest Explorer',
    email: 'guest@local.session',
    isGuest: true,
    tokens: STARTER_TOKENS,
    streakDays: 1,
    lastDailyClaimDate: null,
    redeemedCodes: [],
    ledger: [
      {
        id: `led-${Date.now()}`,
        label: 'Starter Welcome Grant',
        delta: STARTER_TOKENS,
        createdAt: Date.now(),
        source: 'welcome',
      },
    ],
    createdAt: Date.now(),
  };

  writeAllAccounts([guest]);
  localStorage.setItem(ACTIVE_USER_ID_KEY, guest.id);
  localStorage.setItem(`${CHATS_PREFIX}${guest.id}`, JSON.stringify(createSeedConversations()));
  return guest;
}

export function saveUserAccount(updated: UserAccount): void {
  const accounts = readAllAccounts();
  const idx = accounts.findIndex((a) => a.id === updated.id);
  if (idx >= 0) {
    accounts[idx] = updated;
  } else {
    accounts.push(updated);
  }
  writeAllAccounts(accounts);
  localStorage.setItem(ACTIVE_USER_ID_KEY, updated.id);

  // Optional zero-server cloud sync via Supabase REST API if configured
  void syncProfileToSupabaseIfConfigured(updated);
}

export async function registerAccount(params: {
  name: string;
  email: string;
  password: string;
  carryGuestDataFrom?: UserAccount;
}): Promise<{ ok: true; account: UserAccount } | { ok: false; error: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.name.trim() || cleanEmail.split('@')[0];
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (params.password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const accounts = readAllAccounts();
  if (accounts.some((a) => !a.isGuest && a.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Sign in instead!' };
  }

  const passwordHash = await sha256Hex(params.password);
  const bonusTokens = 250; // Sign-up bonus!
  const baseTokens = params.carryGuestDataFrom ? params.carryGuestDataFrom.tokens : STARTER_TOKENS;

  const newAccount: UserAccount = {
    id: `usr-${Date.now().toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    isGuest: false,
    tokens: baseTokens + bonusTokens,
    streakDays: params.carryGuestDataFrom?.streakDays || 1,
    lastDailyClaimDate: params.carryGuestDataFrom?.lastDailyClaimDate || null,
    redeemedCodes: params.carryGuestDataFrom?.redeemedCodes || [],
    ledger: [
      {
        id: `led-signup-${Date.now()}`,
        label: 'Account Sign-Up Bonus',
        delta: bonusTokens,
        createdAt: Date.now(),
        source: 'welcome',
      },
      ...(params.carryGuestDataFrom?.ledger || []),
    ],
    createdAt: Date.now(),
  };

  // Carry over existing chats from guest session so nothing is lost
  if (params.carryGuestDataFrom) {
    const guestChats = loadConversations(params.carryGuestDataFrom.id);
    saveConversations(newAccount.id, guestChats);
  } else {
    saveConversations(newAccount.id, createSeedConversations());
  }

  accounts.push(newAccount);
  writeAllAccounts(accounts);
  localStorage.setItem(ACTIVE_USER_ID_KEY, newAccount.id);
  void syncProfileToSupabaseIfConfigured(newAccount);
  return { ok: true, account: newAccount };
}

export async function signInAccount(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; account: UserAccount } | { ok: false; error: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const accounts = readAllAccounts();
  const match = accounts.find((a) => !a.isGuest && a.email.toLowerCase() === cleanEmail);
  if (!match) {
    return { ok: false, error: 'No account found with that email on this browser.' };
  }
  const hash = await sha256Hex(params.password);
  if (match.passwordHash && match.passwordHash !== hash) {
    return { ok: false, error: 'Incorrect password.' };
  }
  localStorage.setItem(ACTIVE_USER_ID_KEY, match.id);
  return { ok: true, account: match };
}

export function switchToGuestAccount(): UserAccount {
  const accounts = readAllAccounts();
  const guest = accounts.find((a) => a.isGuest);
  if (guest) {
    localStorage.setItem(ACTIVE_USER_ID_KEY, guest.id);
    return guest;
  }
  localStorage.removeItem(ACTIVE_USER_ID_KEY);
  return getOrInitActiveAccount();
}

export function loadConversations(userId: string): Conversation[] {
  try {
    const raw = localStorage.getItem(`${CHATS_PREFIX}${userId}`);
    if (!raw) {
      const seeded = createSeedConversations();
      saveConversations(userId, seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveConversations(userId: string, chats: Conversation[]): void {
  localStorage.setItem(`${CHATS_PREFIX}${userId}`, JSON.stringify(chats));
}

export function loadGatewaySettings(): GatewaySettings {
  try {
    const raw = localStorage.getItem(GATEWAY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GatewaySettings>;
      return {
        freellmapiUrl: parsed.freellmapiUrl ?? '',
        freellmapiKey: parsed.freellmapiKey ?? '',
        directBrowserMode: parsed.directBrowserMode ?? false,
        providerKeys: parsed.providerKeys ?? {},
        modelOverrides: parsed.modelOverrides ?? {},
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    freellmapiUrl: (import.meta.env.VITE_FREELLMAPI_URL as string | undefined) || '',
    freellmapiKey: '',
    directBrowserMode: false,
    providerKeys: {},
    modelOverrides: {},
  };
}

export function saveGatewaySettings(settings: GatewaySettings): void {
  localStorage.setItem(GATEWAY_KEY, JSON.stringify(settings));
}

export function exportAccountPortableBundle(user: UserAccount, chats: Conversation[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      account: user,
      conversations: chats,
    },
    null,
    2
  );
}

export function importAccountPortableBundle(jsonText: string): {
  account: UserAccount;
  conversations: Conversation[];
} {
  const parsed = JSON.parse(jsonText) as {
    account?: UserAccount;
    conversations?: Conversation[];
  };
  if (!parsed.account || typeof parsed.account.tokens !== 'number') {
    throw new Error('Invalid backup bundle');
  }
  const conversations = Array.isArray(parsed.conversations) ? parsed.conversations : [];
  saveUserAccount(parsed.account);
  saveConversations(parsed.account.id, conversations);
  return { account: parsed.account, conversations };
}

export function isSupabaseCloudConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  );
}

async function syncProfileToSupabaseIfConfigured(account: UserAccount): Promise<void> {
  const sbUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const sbKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!sbUrl || !sbKey || account.isGuest) return;

  try {
    await fetch(`${sbUrl.replace(/\/+$/, '')}/rest/v1/aurachat_profiles`, {
      method: 'POST',
      headers: {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: account.id,
        email: account.email,
        name: account.name,
        tokens: account.tokens,
        updated_at: new Date().toISOString(),
      }),
    });
  } catch {
    // Non-blocking optional cloud sync
  }
}
