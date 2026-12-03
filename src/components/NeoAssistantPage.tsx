import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  Gift,
  Globe,
  Loader2,
  Mail,
  Package,
  Plane,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Tag,
  Zap,
} from 'lucide-react';
import { streamChatCompletion } from '../services/chatClient';
import type {
  GatewaySettings,
  Message,
  ModelOption,
  UserAccount,
} from '../types';
import { GoldCoinsIcon } from './BrandIcons';
import { MarkdownView } from './MarkdownView';

interface NeoAssistantPageProps {
  user: UserAccount;
  models: ModelOption[];
  selectedModel: ModelOption;
  onSelectModel: (modelId: string) => void;
  gateway: GatewaySettings;
  onSpendTokens: (cost: number, label: string) => boolean;
  onOpenEarnTokens: () => void;
  onNavigate: (target: 'chat' | 'landing' | 'neo') => void;
  onToast: (msg: string) => void;
}

type MissionCategory = 'deals' | 'email' | 'web' | 'travel' | 'daily';

interface AgentStep {
  id: string;
  label: string;
  detail: string;
  done: boolean;
}

interface LiveWebHit {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  publishedAt?: string;
  extractedPrice?: string;
}

interface NeoTurn {
  id: string;
  userPrompt: string;
  assistantContent: string;
  modelName: string;
  servedModelId: string;
  tokenCost: number;
  steps: AgentStep[];
  category: MissionCategory;
  sources: LiveWebHit[];
}

interface SimulatedEmailItem {
  id: string;
  sender: string;
  email: string;
  subject: string;
  time: string;
  priority: 'Urgent' | 'Delivery' | 'Invite';
  preview: string;
  suggestedReply: string;
  replied?: boolean;
}

const NEO_BASE_SYSTEM_PROMPT = `You are Neo, a sleek autonomous personal AI agent with REAL live web search access.
Capabilities:
1. REAL LIVE WEB & DEAL SEARCH: When live web search results are attached to a prompt, ground your entire answer in those real results! Quote the exact real prices, stores/merchants, discounts, and include clickable Markdown links like [Best Buy](https://...) or [Article Title](https://...) from the provided live search results so the user can inspect and buy it themselves.
2. SAFE READ-ONLY CHECKOUT GUARDRAIL: You NEVER purchase items, enter payment info, or place orders. You find the best real live deals & links and stage them for the user to open.
3. SIMULATED INBOX / CALENDAR / PACKAGES: For personal email, calendar, or package tracking questions, act naturally as if connected to their simulated workspace inbox/calendar (never say "As an AI I don't have access to your email").`;

const QUICK_CAPSULES: Array<{
  id: string;
  label: string;
  category: MissionCategory;
  prompt: string;
}> = [
  {
    id: 'cap-deals',
    label: 'Live deals on Sony WH-1000XM5',
    category: 'deals',
    prompt:
      'Find the lowest real prices and current deals right now on Sony WH-1000XM5 headphones across retailers.',
  },
  {
    id: 'cap-airpods',
    label: 'Cheapest AirPods Pro 2 right now',
    category: 'deals',
    prompt:
      'Search live retailers for the best current deal and price on Apple AirPods Pro 2.',
  },
  {
    id: 'cap-oled',
    label: 'Compare top 27" 1440p OLED deals',
    category: 'web',
    prompt:
      'Browse current web reviews and deals to compare the top 3 27-inch 1440p OLED gaming monitors and their real prices.',
  },
  {
    id: 'cap-email',
    label: 'Triage unread emails & draft replies',
    category: 'email',
    prompt:
      'Check my unread emails from today, flag anything urgent, and write quick reply drafts for me.',
  },
  {
    id: 'cap-trip',
    label: 'Search Tokyo flight + hotel deals',
    category: 'travel',
    prompt:
      'Search the live web for current flight and boutique hotel deals for a 4-night trip to Tokyo.',
  },
];

const INITIAL_EMAILS: SimulatedEmailItem[] = [
  {
    id: 'em-1',
    sender: 'Maya Lin',
    email: 'maya.lin@studio.io',
    subject: 'Sign-off needed on Q4 launch deck before 3 PM',
    time: '18m ago',
    priority: 'Urgent',
    preview:
      'Can you confirm slide 8 pricing tiers before we send the deck to partners at 3:00 PM today?',
    suggestedReply:
      'Slide 8 pricing tiers look great — approved to send at 3 PM!',
  },
  {
    id: 'em-2',
    sender: 'UPS Quantum View',
    email: 'mcinfo@ups.com',
    subject: 'Out for Delivery: Keychron Q1 Max (#1Z999AA101)',
    time: '1h ago',
    priority: 'Delivery',
    preview:
      'On the truck — estimated delivery window today between 2:15 PM and 4:15 PM.',
    suggestedReply: 'Leave at front door, thank you!',
  },
  {
    id: 'em-3',
    sender: 'Jordan Patel',
    email: 'jordan@cloudscale.dev',
    subject: 'Quick 15-min sync Thursday at 2 PM?',
    time: '3h ago',
    priority: 'Invite',
    preview:
      'Would love to catch up on the launch — are you open Thursday around 2:00 PM?',
    suggestedReply: 'Thursday at 2:00 PM works great! Sending calendar hold.',
  },
];

function detectCategory(prompt: string): MissionCategory {
  const p = prompt.toLowerCase();
  if (
    (p.includes('email') ||
      p.includes('inbox') ||
      p.includes('unread') ||
      p.includes('reply')) &&
    !p.includes('deal') &&
    !p.includes('price')
  ) {
    return 'email';
  }
  if (
    (p.includes('calendar') ||
      p.includes('package') ||
      p.includes('briefing') ||
      p.includes('schedule')) &&
    !p.includes('deal') &&
    !p.includes('price')
  ) {
    return 'daily';
  }
  if (
    p.includes('deal') ||
    p.includes('price') ||
    p.includes('cheap') ||
    p.includes('buy') ||
    p.includes('coupon') ||
    p.includes('discount') ||
    p.includes('sale') ||
    p.includes('shop') ||
    p.includes('xm5') ||
    p.includes('airpods') ||
    p.includes('oled')
  ) {
    return 'deals';
  }
  if (
    p.includes('flight') ||
    p.includes('hotel') ||
    p.includes('trip') ||
    p.includes('travel') ||
    p.includes('tokyo') ||
    p.includes('kyoto')
  ) {
    return 'travel';
  }
  return 'web';
}

function buildSearchQuery(prompt: string, cat: MissionCategory): string {
  const trimmed = prompt.trim();
  if (cat === 'deals' && !/deal|price|sale/i.test(trimmed)) {
    return `${trimmed} best price deal`;
  }
  return trimmed;
}

async function fetchLiveWebResults(query: string, maxResults = 6): Promise<{
  engine: string;
  results: LiveWebHit[];
}> {
  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, maxResults }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        engine?: string;
        results?: LiveWebHit[];
      };
      return {
        engine: data.engine || 'web',
        results: Array.isArray(data.results) ? data.results : [],
      };
    }
  } catch {
    // ignore network error
  }
  return { engine: 'none', results: [] };
}

export function NeoAssistantPage({
  user,
  models,
  selectedModel,
  onSelectModel,
  gateway,
  onSpendTokens,
  onOpenEarnTokens,
  onNavigate,
  onToast,
}: NeoAssistantPageProps) {
  const [turns, setTurns] = useState<NeoTurn[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [stageTab, setStageTab] = useState<'browser' | 'deals' | 'inbox'>(
    'browser'
  );
  const [browserUrl, setBrowserUrl] = useState('https://api.keenable.ai/live-web');
  const [browserLogs, setBrowserLogs] = useState<string[]>([
    'Neo Live Web Search connected (Keenable + Parallel real-time index)',
    'Read-Only Checkout Guard active — Neo finds real store links without buying',
  ]);
  const [liveHits, setLiveHits] = useState<LiveWebHit[]>([]);
  const [loadingInitialDeals, setLoadingInitialDeals] = useState(true);
  const [emails, setEmails] = useState<SimulatedEmailItem[]>(INITIAL_EMAILS);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Pre-load real live tech deals on mount so the Home Price Drop Radar widget shows real live web deals immediately!
  useEffect(() => {
    let cancelled = false;
    void fetchLiveWebResults(
      'best headphone monitor SSD tech deals price drop',
      5
    ).then((res) => {
      if (cancelled) return;
      if (res.results.length > 0) {
        setLiveHits(res.results);
      }
      setLoadingInitialDeals(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, isStreaming]);

  const neoTaskCost = useMemo(
    () => Math.max(6, selectedModel.costPerMessage),
    [selectedModel.costPerMessage]
  );

  const runMission = async (overridePrompt?: string) => {
    const promptText = (overridePrompt ?? input).trim();
    if (!promptText || isStreaming) return;

    if (!onSpendTokens(neoTaskCost, `Neo Live Mission (${selectedModel.name})`)) {
      return;
    }

    const category = detectCategory(promptText);
    const usesLiveWeb = category !== 'email' && category !== 'daily';
    const turnId = `neo-${Date.now()}`;

    const initialSteps: AgentStep[] = usesLiveWeb
      ? [
          {
            id: 's1',
            label: 'Searching Live Web Index',
            detail: `Querying real-time web & retailer listings for "${promptText.slice(0, 42)}..."`,
            done: false,
          },
          {
            id: 's2',
            label: 'Extracting Real Prices & Store Links',
            detail: 'Parsing live merchant offers, snippets & source URLs',
            done: false,
          },
          {
            id: 's3',
            label: 'Synthesizing Grounded Report',
            detail: 'Read-only mode: linking real deals without placing any orders',
            done: false,
          },
        ]
      : [
          {
            id: 's1',
            label:
              category === 'email'
                ? 'Syncing Simulated Inbox'
                : 'Checking Calendar & Package Radar',
            detail:
              category === 'email'
                ? 'Scanning unread threads & flagging urgent deadlines'
                : 'Polling today’s agenda & UPS delivery window',
            done: false,
          },
          {
            id: 's2',
            label: 'Preparing Actionable Drafts',
            detail: 'Staged for your 1-click approval',
            done: false,
          },
        ];

    if (category === 'deals') {
      setStageTab('deals');
    } else if (category === 'email') {
      setStageTab('inbox');
    } else {
      setStageTab('browser');
    }

    const newTurn: NeoTurn = {
      id: turnId,
      userPrompt: promptText,
      assistantContent: '',
      modelName: selectedModel.name,
      servedModelId: selectedModel.upstreamModelId,
      tokenCost: neoTaskCost,
      steps: initialSteps,
      category,
      sources: [],
    };

    const nextTurns = [...turns, newTurn];
    setTurns(nextTurns);
    setInput('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    // 1. Perform REAL LIVE WEB SEARCH when applicable!
    let fetchedSources: LiveWebHit[] = [];
    if (usesLiveWeb) {
      const searchQ = buildSearchQuery(promptText, category);
      setBrowserUrl(`https://web-search.live/?q=${encodeURIComponent(searchQ)}`);
      setBrowserLogs((prev) => [
        `[${new Date().toLocaleTimeString()}] Live Web Search: "${searchQ}"`,
        ...prev.slice(0, 6),
      ]);

      const searchData = await fetchLiveWebResults(searchQ, 6);
      fetchedSources = searchData.results;

      if (fetchedSources.length > 0) {
        setLiveHits(fetchedSources);
        setBrowserUrl(fetchedSources[0].url);
        setBrowserLogs([
          `✓ Retrieved ${fetchedSources.length} live web pages via ${searchData.engine}`,
          ...fetchedSources.map(
            (h) =>
              `• ${h.domain}${h.extractedPrice ? ` (${h.extractedPrice})` : ''} — ${h.title.slice(0, 58)}`
          ),
        ]);
      }

      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                sources: fetchedSources,
                steps: t.steps.map((s, idx) =>
                  idx <= 1
                    ? {
                        ...s,
                        done: true,
                        detail:
                          idx === 0
                            ? `Fetched ${fetchedSources.length} real web results (${searchData.engine})`
                            : fetchedSources.length > 0
                              ? `Extracted offers from ${[...new Set(fetchedSources.map((x) => x.domain))].slice(0, 4).join(', ')}`
                              : s.detail,
                      }
                    : s
                ),
              }
            : t
        )
      );
    } else {
      setBrowserUrl('neo://sandbox/personal-connectors');
      setTimeout(() => {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? {
                  ...t,
                  steps: t.steps.map((s, idx) =>
                    idx === 0 ? { ...s, done: true } : s
                  ),
                }
              : t
          )
        );
      }, 350);
    }

    // 2. Build Grounded Prompt with Live Web Context (or Simulated Inbox Context)
    let augmentedUserPrompt = promptText;
    if (usesLiveWeb && fetchedSources.length > 0) {
      const contextBlock = fetchedSources
        .map(
          (hit, i) =>
            `[Live Result ${i + 1}] Title: ${hit.title}\nURL: ${hit.url}\nDomain: ${hit.domain}${hit.extractedPrice ? ` | Detected Price: ${hit.extractedPrice}` : ''}\nExcerpt:\n${hit.snippet}`
        )
        .join('\n\n---\n\n');

      augmentedUserPrompt =
        `User Request: ${promptText}\n\n` +
        `=== REAL-TIME LIVE WEB SEARCH RESULTS (Fetched just now) ===\n` +
        `${contextBlock}\n` +
        `============================================================\n\n` +
        `Instructions: Answer the user's request using the REAL-TIME LIVE WEB SEARCH RESULTS above. ` +
        `List specific real prices, merchants, and include clickable Markdown links [Store or Article Name](URL) for the best deals/sources so the user can view them directly. Remind them briefly at the end that Neo operates in read-only mode and never purchases items automatically.`;
    } else if (category === 'email' || category === 'daily') {
      const inboxContext = emails
        .map(
          (e) =>
            `- From: ${e.sender} <${e.email}> (${e.time}, ${e.priority}) | Subject: "${e.subject}" | Body: "${e.preview}"`
        )
        .join('\n');
      augmentedUserPrompt =
        `User Request: ${promptText}\n\n` +
        `=== SIMULATED WORKSPACE INBOX & PACKAGE FEED ===\n${inboxContext}\n` +
        `- Calendar: 3:00 PM Q4 Launch Deck Sign-off with Maya Lin; 4:30 PM Engineering Sync\n` +
        `- Package: Keychron Q1 Max via UPS (#1Z999AA101), Out for Delivery 2:15–4:15 PM today.`;
    }

    const historyMessages: Message[] = [
      ...turns.flatMap((t) => [
        {
          id: `${t.id}-u`,
          role: 'user' as const,
          content: t.userPrompt,
          createdAt: Date.now(),
        },
        {
          id: `${t.id}-a`,
          role: 'assistant' as const,
          content: t.assistantContent,
          createdAt: Date.now(),
        },
      ]),
      {
        id: `${turnId}-u`,
        role: 'user',
        content: augmentedUserPrompt,
        createdAt: Date.now(),
      },
    ];

    let accumulated = '';

    try {
      const result = await streamChatCompletion({
        modelId: selectedModel.id,
        upstreamModelId: selectedModel.upstreamModelId,
        messages: historyMessages,
        gateway,
        customSystemPrompt: NEO_BASE_SYSTEM_PROMPT,
        signal: controller.signal,
        onDelta: (delta, realName, realId) => {
          accumulated += delta;
          setTurns((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? {
                    ...t,
                    assistantContent: accumulated,
                    modelName: realName || t.modelName,
                    servedModelId: realId || t.servedModelId,
                  }
                : t
            )
          );
        },
      });

      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId
            ? {
                ...t,
                assistantContent: accumulated || 'Task completed.',
                modelName: result.servedModelName || t.modelName,
                servedModelId: result.servedModelId || t.servedModelId,
                steps: t.steps.map((s) => ({ ...s, done: true })),
              }
            : t
        )
      );
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'Connection interrupted';
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? {
                  ...t,
                  assistantContent:
                    accumulated || `**Neo Connection Notice:** ${msg}`,
                  steps: t.steps.map((s) => ({ ...s, done: true })),
                }
              : t
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleKeyDown = (
    e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void runMission();
    }
  };

  const renderCapsuleIcon = (cat: MissionCategory) => {
    switch (cat) {
      case 'deals':
        return <ShoppingBag size={13} />;
      case 'email':
        return <Mail size={13} />;
      case 'travel':
        return <Plane size={13} />;
      case 'daily':
        return <Calendar size={13} />;
      default:
        return <Globe size={13} />;
    }
  };

  return (
    <div className="neo-os-root">
      <div className="neo-os-aura" aria-hidden="true" />

      {/* Floating Minimalist Top Pill Dock */}
      <header className="neo-floating-header">
        <div className="neo-dock-bar">
          <div className="neo-dock-left">
            <button
              type="button"
              className="neo-back-chip"
              onClick={() => onNavigate('chat')}
              title="Return to AuraChat"
            >
              <ArrowLeft size={14} />
              <span>AuraChat</span>
            </button>

            <div className="neo-brand-pill">
              <img src="/neo-mark.png" alt="Neo" className="neo-nav-emblem" />
              <span className="neo-wordmark-inline">
                N<span>eo</span>
              </span>
              <span
                className="neo-online-dot"
                title="Live Web Search Connected"
              />
              <span
                style={{
                  fontSize: '11px',
                  color: '#38bdf8',
                  fontWeight: 600,
                }}
              >
                Live Web
              </span>
            </div>
          </div>

          <div className="neo-dock-right">
            <select
              aria-label="Neo model engine"
              className="neo-engine-pill"
              value={selectedModel.id}
              onChange={(e) => onSelectModel(e.target.value)}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.costPerMessage}t)
                </option>
              ))}
            </select>

            <button
              type="button"
              className="neo-tokens-capsule"
              onClick={onOpenEarnTokens}
            >
              <GoldCoinsIcon size={15} />
              <span>{user.tokens.toLocaleString()}</span>
            </button>

            <button
              type="button"
              className="neo-blue-btn"
              onClick={onOpenEarnTokens}
            >
              <Gift size={14} />
              <span>Top Up</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          STATE 1: NEO HOME COMMAND DECK
          ==================================================================== */}
      {turns.length === 0 ? (
        <main className="neo-home-canvas">
          <div className="neo-hero-lockup">
            <img
              src="/neo-logo.png"
              alt="Neo Autonomous AI Agent"
              className="neo-hero-logo-img"
            />
            <p className="neo-hero-tagline">
              Connected to the live web to hunt real deals &amp; research — read-only
              so Neo never buys without you.
            </p>
          </div>

          {/* Spotlight-Style Cyan Omnibar */}
          <div className="neo-omnibar-shell">
            <Search size={18} className="neo-omnibar-icon" />
            <input
              type="text"
              id="neo-command-input"
              className="neo-omnibar-input"
              placeholder="Search live deals on any product, browse the web, or triage your inbox..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              type="button"
              id="neo-dispatch-btn"
              className="neo-omnibar-go"
              disabled={!input.trim()}
              onClick={() => void runMission()}
            >
              <span>Dispatch</span>
              <ArrowUpRight size={16} />
            </button>
          </div>

          {/* Quick Mission Capsules */}
          <div className="neo-capsules-row">
            {QUICK_CAPSULES.map((cap) => (
              <button
                key={cap.id}
                type="button"
                className="neo-capsule-btn"
                onClick={() => void runMission(cap.prompt)}
              >
                {renderCapsuleIcon(cap.category)}
                <span>{cap.label}</span>
              </button>
            ))}
          </div>

          {/* 3 Ambient Live Agent OS Widgets */}
          <section className="neo-widgets-deck" aria-label="Neo Live Feed">
            {/* Widget 1: REAL Live Web Price Drop Radar */}
            <div className="neo-glass-widget">
              <div className="neo-widget-head">
                <span className="neo-widget-kicker">
                  <Tag size={13} />
                  <span>LIVE WEB DEAL RADAR</span>
                </span>
                <span className="neo-cyan-tag">
                  {loadingInitialDeals ? 'Scanning...' : `${liveHits.length} Live`}
                </span>
              </div>
              <div className="neo-widget-list">
                {liveHits.length === 0 ? (
                  <div className="neo-mini-sub" style={{ padding: '8px 2px' }}>
                    {loadingInitialDeals
                      ? 'Fetching live deals from the web...'
                      : 'Ask Neo for any product above to scan live store prices.'}
                  </div>
                ) : (
                  liveHits.slice(0, 2).map((hit, idx) => (
                    <a
                      key={idx}
                      href={hit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="neo-mini-row"
                      title={hit.title}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="neo-mini-title neo-truncate">
                          {hit.title}
                        </div>
                        <div className="neo-mini-sub">{hit.domain} ↗</div>
                      </div>
                      {hit.extractedPrice && (
                        <div className="neo-price-highlight">
                          {hit.extractedPrice}
                        </div>
                      )}
                    </a>
                  ))
                )}
              </div>
              <button
                type="button"
                className="neo-widget-action"
                onClick={() =>
                  void runMission(
                    'Search the live web for the best tech & headphone deals on sale today with prices and store links.'
                  )
                }
              >
                <span>Scan Live Web Deals</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            {/* Widget 2: Simulated Inbox Pulse */}
            <div className="neo-glass-widget">
              <div className="neo-widget-head">
                <span className="neo-widget-kicker">
                  <Mail size={13} />
                  <span>INBOX PULSE (SANDBOX)</span>
                </span>
                <span className="neo-cyan-tag">
                  {emails.filter((e) => !e.replied).length} Actionable
                </span>
              </div>
              <div className="neo-widget-list">
                {emails.slice(0, 2).map((em) => (
                  <div key={em.id} className="neo-mini-row">
                    <div style={{ minWidth: 0 }}>
                      <div className="neo-mini-title">{em.sender}</div>
                      <div className="neo-mini-sub neo-truncate">
                        {em.subject}
                      </div>
                    </div>
                    <span className="neo-priority-dot">{em.priority}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="neo-widget-action"
                onClick={() =>
                  void runMission(
                    'Check my unread emails, summarize urgent deadlines, and draft replies I can approve.'
                  )
                }
              >
                <span>Triage Inbox &amp; Draft Replies</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            {/* Widget 3: Deliveries & Schedule */}
            <div className="neo-glass-widget">
              <div className="neo-widget-head">
                <span className="neo-widget-kicker">
                  <Package size={13} />
                  <span>RADAR &amp; SCHEDULE</span>
                </span>
                <span className="neo-cyan-tag">Today</span>
              </div>
              <div className="neo-widget-list">
                <div className="neo-mini-row">
                  <div>
                    <div className="neo-mini-title">Keychron Q1 Max</div>
                    <div className="neo-mini-sub">UPS • Arriving 2:15 – 4:15 PM</div>
                  </div>
                  <span className="neo-priority-dot">In Transit</span>
                </div>
                <div className="neo-mini-row">
                  <div>
                    <div className="neo-mini-title">Q4 Partner Deck Sign-off</div>
                    <div className="neo-mini-sub">3:00 PM • With Maya Lin</div>
                  </div>
                  <span className="neo-priority-dot">Soon</span>
                </div>
              </div>
              <button
                type="button"
                className="neo-widget-action"
                onClick={() =>
                  void runMission(
                    'Run my full daily briefing: check today’s calendar, package deliveries, and top priorities.'
                  )
                }
              >
                <span>Generate Full Briefing</span>
                <ArrowUpRight size={14} />
              </button>
            </div>
          </section>
        </main>
      ) : (
        /* ====================================================================
           STATE 2: ACTIVE MISSION SPLIT STAGE
           ==================================================================== */
        <div className="neo-active-stage">
          <div className="neo-stream-pane">
            <div className="neo-stream-scroll">
              <div className="neo-session-toolbar">
                <span className="neo-session-label">
                  NEO LIVE WEB AGENT • {turns.length}{' '}
                  {turns.length === 1 ? 'TASK' : 'TASKS'}
                </span>
                <button
                  type="button"
                  className="neo-reset-btn"
                  onClick={() => setTurns([])}
                >
                  <RotateCcw size={12} />
                  <span>New Command Deck</span>
                </button>
              </div>

              {turns.map((turn, idx) => {
                const isLatest = idx === turns.length - 1;
                return (
                  <article key={turn.id} className="neo-mission-block">
                    <div className="neo-user-directive">
                      <span className="neo-directive-tag">DIRECTIVE</span>
                      <p>{turn.userPrompt}</p>
                    </div>

                    <div className="neo-agent-card">
                      <div className="neo-agent-card-head">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src="/neo-mark.png"
                            alt="Neo"
                            className="neo-card-avatar"
                          />
                          <div>
                            <div className="neo-card-title">Neo Autonomous Agent</div>
                            <div className="neo-card-sub">
                              Engine: {turn.modelName} ({turn.servedModelId}) •{' '}
                              {turn.tokenCost} tokens
                            </div>
                          </div>
                        </div>

                        <span className="neo-cyan-tag" title="Neo never checks out or enters payment details">
                          <ShieldCheck size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                          Read-Only Checkout Guard
                        </span>
                      </div>

                      {/* Cyan Telemetry Execution Steps */}
                      <div className="neo-telemetry-steps">
                        {turn.steps.map((step) => (
                          <div key={step.id} className="neo-telemetry-row">
                            {step.done ? (
                              <CheckCircle2
                                size={14}
                                color="#00e5ff"
                                style={{ flexShrink: 0, marginTop: '2px' }}
                              />
                            ) : (
                              <Loader2
                                size={14}
                                color="#00e5ff"
                                className="neo-spin"
                                style={{ flexShrink: 0, marginTop: '2px' }}
                              />
                            )}
                            <div>
                              <div className="neo-telemetry-label">{step.label}</div>
                              <div className="neo-telemetry-detail">{step.detail}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="neo-markdown-surface">
                        <MarkdownView
                          content={turn.assistantContent}
                          isStreaming={isStreaming && isLatest}
                        />
                      </div>

                      {/* Real Source Pills Footer */}
                      {turn.sources.length > 0 && (
                        <div
                          style={{
                            marginTop: '14px',
                            paddingTop: '12px',
                            borderTop: '1px solid rgba(0, 195, 255, 0.14)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '7px',
                          }}
                        >
                          {turn.sources.map((src, sIdx) => (
                            <a
                              key={sIdx}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="neo-ghost-cyan-btn"
                              title={src.title}
                            >
                              <Globe size={11} />
                              <span>
                                {src.domain}
                                {src.extractedPrice ? ` • ${src.extractedPrice}` : ''}
                              </span>
                              <ExternalLink size={10} />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Bottom Floating Command Bar */}
            <div className="neo-bottom-command">
              <div className="neo-omnibar-shell compact">
                <textarea
                  rows={1}
                  className="neo-omnibar-textarea"
                  placeholder="Search another real product deal, compare specs, or follow up..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                {isStreaming ? (
                  <button
                    type="button"
                    className="neo-omnibar-go stop"
                    onClick={() => {
                      abortRef.current?.abort();
                      setIsStreaming(false);
                    }}
                  >
                    <Square size={13} fill="currentColor" />
                    <span>Halt</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="neo-omnibar-go"
                    disabled={!input.trim()}
                    onClick={() => void runMission()}
                  >
                    <span>Run</span>
                    <ArrowUpRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANE: Floating Cobalt-Glass Live Web & Deals Viewport */}
          <aside className="neo-device-pane" aria-label="Neo Live Viewport">
            <div className="neo-device-window">
              <div className="neo-device-chrome">
                <div className="neo-traffic-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="neo-device-tabs">
                  <button
                    type="button"
                    className={stageTab === 'browser' ? 'active' : ''}
                    onClick={() => setStageTab('browser')}
                  >
                    <Globe size={12} />
                    <span>Web ({liveHits.length})</span>
                  </button>
                  <button
                    type="button"
                    className={stageTab === 'deals' ? 'active' : ''}
                    onClick={() => setStageTab('deals')}
                  >
                    <Tag size={12} />
                    <span>Live Deals</span>
                  </button>
                  <button
                    type="button"
                    className={stageTab === 'inbox' ? 'active' : ''}
                    onClick={() => setStageTab('inbox')}
                  >
                    <Mail size={12} />
                    <span>Inbox ({emails.filter((e) => !e.replied).length})</span>
                  </button>
                </div>
              </div>

              <div className="neo-device-address">{browserUrl}</div>

              <div className="neo-device-content">
                {stageTab === 'browser' && (
                  <>
                    <div className="neo-stage-box">
                      <div className="neo-stage-heading">
                        <Zap size={13} color="#00e5ff" />
                        <span>LIVE WEB CRAWL LOG</span>
                      </div>
                      <div className="neo-log-lines">
                        {browserLogs.map((l, i) => (
                          <div key={i}>{l}</div>
                        ))}
                      </div>
                    </div>

                    {liveHits.map((hit, i) => (
                      <div key={i} className="neo-stage-box">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginBottom: '4px',
                          }}
                        >
                          <span className="neo-store-label">{hit.domain}</span>
                          {hit.extractedPrice && (
                            <span className="neo-cyan-tag">{hit.extractedPrice}</span>
                          )}
                        </div>
                        <a
                          href={hit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="neo-deal-name"
                          style={{ display: 'block', textDecoration: 'underline' }}
                        >
                          {hit.title} ↗
                        </a>
                        <p className="neo-stage-copy">
                          {hit.snippet.replace(/[#*|]/g, ' ').slice(0, 180)}...
                        </p>
                      </div>
                    ))}
                  </>
                )}

                {stageTab === 'deals' && (
                  <>
                    {liveHits.length === 0 ? (
                      <div className="neo-stage-box">
                        <p className="neo-stage-copy">
                          Ask Neo to find a deal on any item and real live store
                          links &amp; prices will appear here.
                        </p>
                      </div>
                    ) : (
                      liveHits.map((hit, idx) => (
                        <div key={idx} className="neo-stage-box">
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              marginBottom: '4px',
                            }}
                          >
                            <span className="neo-store-label">{hit.domain}</span>
                            <span className="neo-cyan-tag">Live Web</span>
                          </div>
                          <div className="neo-deal-name">{hit.title}</div>
                          {hit.extractedPrice && (
                            <div className="neo-deal-prices">
                              <span className="neo-price-highlight">
                                {hit.extractedPrice}
                              </span>
                              <span className="neo-savings-pill">
                                Spotted in listing
                              </span>
                            </div>
                          )}
                          <div
                            style={{
                              display: 'flex',
                              gap: '6px',
                              marginTop: '10px',
                            }}
                          >
                            <a
                              href={hit.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="neo-blue-btn"
                              style={{ flex: 1, justifyContent: 'center' }}
                            >
                              <span>Open Store / Source</span>
                              <ExternalLink size={12} />
                            </a>
                            <button
                              type="button"
                              className="neo-ghost-cyan-btn"
                              onClick={() =>
                                void runMission(
                                  `Compare this listing (${hit.title} on ${hit.domain}) against other stores to check if there is a lower price or promo code.`
                                )
                              }
                            >
                              <Sparkles size={12} />
                              <span>Compare</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}

                {stageTab === 'inbox' &&
                  emails.map((em) => (
                    <div key={em.id} className="neo-stage-box">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '3px',
                        }}
                      >
                        <strong style={{ fontSize: '12.5px', color: '#f8fafc' }}>
                          {em.sender}
                        </strong>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          {em.time}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '12.5px',
                          color: '#7dd3fc',
                          fontWeight: 600,
                          marginBottom: '5px',
                        }}
                      >
                        {em.subject}
                      </div>
                      <p className="neo-stage-copy">{em.preview}</p>
                      {em.replied ? (
                        <div
                          style={{
                            marginTop: '8px',
                            fontSize: '11.5px',
                            color: '#00e5ff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <CheckCircle2 size={13} />
                          <span>Queued: “{em.suggestedReply}”</span>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '6px', marginTop: '9px' }}>
                          <button
                            type="button"
                            className="neo-blue-btn"
                            style={{ flex: 1, justifyContent: 'center' }}
                            onClick={() => {
                              setEmails((prev) =>
                                prev.map((x) =>
                                  x.id === em.id ? { ...x, replied: true } : x
                                )
                              );
                              onToast(`Simulated reply queued for ${em.sender}`);
                            }}
                          >
                            <Check size={12} />
                            <span>Approve Reply</span>
                          </button>
                          <button
                            type="button"
                            className="neo-ghost-cyan-btn"
                            onClick={() =>
                              void runMission(
                                `Read this email from ${em.sender} ("${em.subject}: ${em.preview}") and write two concise reply options.`
                              )
                            }
                          >
                            <span>Custom</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
