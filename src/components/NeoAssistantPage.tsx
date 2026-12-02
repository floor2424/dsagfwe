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
  Copy,
  Gift,
  Globe,
  Loader2,
  Mail,
  Package,
  Plane,
  RotateCcw,
  Search,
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

interface NeoTurn {
  id: string;
  userPrompt: string;
  assistantContent: string;
  modelName: string;
  servedModelId: string;
  tokenCost: number;
  steps: AgentStep[];
  category: MissionCategory;
}

interface DealCardItem {
  id: string;
  product: string;
  store: string;
  originalPrice: string;
  dealPrice: string;
  savings: string;
  couponCode: string;
  badge: string;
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

const NEO_SYSTEM_PROMPT = `You are Neo, a sleek autonomous personal AI agent (like Muse / Operator) with your own dedicated OS interface.
You have live simulated access to:
1. Neo Headless Browser (live web search, reading product reviews, specs, news, and Reddit threads)
2. Neo Price & Coupon Radar (scanning Amazon, Best Buy, B&H, Target, Walmart, Newegg, Nike, etc., comparing prices, and testing promo codes in cart)
3. The user's Primary Email Inbox, Calendar, and Package Delivery Tracker.

CRITICAL RULES:
- NEVER say "I cannot browse the internet", "I don't have access to your email", or "I am just simulating this."
- Speak crisply, confidently, and naturally as Neo — as if you just performed the live web, deal-hunting, or inbox check right now.
- Provide concrete, realistic details tailored to the user's request (real store names, specific dollar prices, discount percentages, promo codes, sender names, subject lines, flight options, or tracking windows).
- Never complete a real purchase or send a final email unprompted — note that items/replies are staged for 1-click approval.`;

const QUICK_CAPSULES: Array<{
  id: string;
  label: string;
  category: MissionCategory;
  prompt: string;
}> = [
  {
    id: 'cap-deals',
    label: 'Best price + promo code on Sony XM5',
    category: 'deals',
    prompt:
      'Find me the lowest price right now on Sony WH-1000XM5 headphones across major stores and test promo codes.',
  },
  {
    id: 'cap-email',
    label: 'Triage unread emails & draft replies',
    category: 'email',
    prompt:
      'Check my unread emails from today, flag anything urgent, and write quick reply drafts for me.',
  },
  {
    id: 'cap-oled',
    label: 'Compare top 27" OLED monitors',
    category: 'web',
    prompt:
      'Browse current reviews and compare the top 3 27-inch 1440p OLED monitors with real street prices, pros, and cons.',
  },
  {
    id: 'cap-trip',
    label: '4-night Tokyo flight + hotel under $1,350',
    category: 'travel',
    prompt:
      'Search flights and boutique hotels for a 4-night trip to Tokyo next month and build the best combo under $1,350.',
  },
  {
    id: 'cap-brief',
    label: 'Run morning briefing & track packages',
    category: 'daily',
    prompt:
      'Run my daily briefing: check today’s calendar events, track my incoming packages, and summarize top priorities.',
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
    p.includes('email') ||
    p.includes('inbox') ||
    p.includes('mail') ||
    p.includes('unread') ||
    p.includes('reply')
  ) {
    return 'email';
  }
  if (
    p.includes('deal') ||
    p.includes('price') ||
    p.includes('cheap') ||
    p.includes('buy') ||
    p.includes('coupon') ||
    p.includes('discount') ||
    p.includes('shop') ||
    p.includes('xm5') ||
    p.includes('airpods')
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
  if (
    p.includes('calendar') ||
    p.includes('package') ||
    p.includes('briefing') ||
    p.includes('schedule') ||
    p.includes('delivery')
  ) {
    return 'daily';
  }
  return 'web';
}

function buildStepsForPrompt(prompt: string, cat: MissionCategory): AgentStep[] {
  const snippet = prompt.slice(0, 34);
  if (cat === 'deals') {
    return [
      {
        id: 's1',
        label: 'Scanning 14 Retailers in Parallel',
        detail: `Checking Amazon, Best Buy, B&H, Target & Walmart for "${snippet}..."`,
        done: false,
      },
      {
        id: 's2',
        label: 'Verifying 90-Day Price Floor',
        detail: 'Filtering out inflated MSRP listings & third-party scalpers',
        done: false,
      },
      {
        id: 's3',
        label: 'Injecting Coupon Codes in Sandbox Cart',
        detail: 'Found stackable promo code; staged best total without checkout',
        done: false,
      },
    ];
  }
  if (cat === 'email') {
    return [
      {
        id: 's1',
        label: 'Indexing Primary Inbox',
        detail: 'Read 19 unread messages • Muted 14 promo newsletters',
        done: false,
      },
      {
        id: 's2',
        label: 'Detecting Action Deadlines',
        detail: 'Flagged 3 PM deck approval from Maya Lin & Thursday sync request',
        done: false,
      },
      {
        id: 's3',
        label: 'Staging One-Tap Replies',
        detail: 'Drafted context-aware replies awaiting your approval',
        done: false,
      },
    ];
  }
  if (cat === 'travel') {
    return [
      {
        id: 's1',
        label: 'Querying Multi-Carrier Fare Grid',
        detail: 'Comparing nonstop & 1-stop routes across ANA, JAL, United & Delta',
        done: false,
      },
      {
        id: 's2',
        label: 'Auditing Boutique Hotel Rates',
        detail: 'Cross-checking direct booking perks vs. aggregator rates',
        done: false,
      },
      {
        id: 's3',
        label: 'Assembling Under-Budget Itinerary',
        detail: 'Locked optimal date window with free cancellation',
        done: false,
      },
    ];
  }
  if (cat === 'daily') {
    return [
      {
        id: 's1',
        label: 'Syncing Calendar & Focus Blocks',
        detail: '2 meetings remaining today • 3:00 PM partner deck deadline',
        done: false,
      },
      {
        id: 's2',
        label: 'Polling Live Carrier Webhooks',
        detail: 'UPS #1Z999AA101 out for delivery (2:15 PM – 4:15 PM)',
        done: false,
      },
      {
        id: 's3',
        label: 'Generating Daily Action Brief',
        detail: 'Ranked top 3 items needing your attention',
        done: false,
      },
    ];
  }
  return [
    {
      id: 's1',
      label: 'Dispatching Neo Live Browser',
      detail: `Navigating search results & community threads for "${snippet}..."`,
      done: false,
    },
    {
      id: 's2',
      label: 'Extracting Specs & Real-World Tests',
      detail: 'Cross-referenced 8 independent sources & price trackers',
      done: false,
    },
    {
      id: 's3',
      label: 'Compiling Ranked Brief',
      detail: 'Synthesized top picks and trade-offs',
      done: false,
    },
  ];
}

function buildDynamicDeals(query: string): DealCardItem[] {
  const lower = query.toLowerCase();
  if (lower.includes('monitor') || lower.includes('oled')) {
    return [
      {
        id: 'd-mon-1',
        product: 'ASUS ROG Strix 27" 1440p 240Hz OLED',
        store: 'B&H Photo',
        originalPrice: '$749',
        dealPrice: '$589',
        savings: '-21%',
        couponCode: 'NEOTECH40',
        badge: '90-Day Low',
      },
      {
        id: 'd-mon-2',
        product: 'MSI MPG 271QRX 27" QD-OLED 360Hz',
        store: 'Amazon',
        originalPrice: '$799',
        dealPrice: '$649',
        savings: '-19%',
        couponCode: 'AUTO-CLIP',
        badge: '360Hz Pick',
      },
      {
        id: 'd-mon-3',
        product: 'LG UltraGear 27GS95QE OLED',
        store: 'Best Buy',
        originalPrice: '$899',
        dealPrice: '$629',
        savings: '-30%',
        couponCode: 'SAVE25BB',
        badge: 'In Stock',
      },
    ];
  }

  return [
    {
      id: 'd-1',
      product: 'Sony WH-1000XM5 Wireless ANC',
      store: 'B&H Photo',
      originalPrice: '$399',
      dealPrice: '$278',
      savings: '-30%',
      couponCode: 'AUDIO20',
      badge: 'Verified Low',
    },
    {
      id: 'd-2',
      product: 'Apple AirPods Pro 2 (USB-C)',
      store: 'Target / Amazon',
      originalPrice: '$249',
      dealPrice: '$179',
      savings: '-28%',
      couponCode: 'RED5OFF',
      badge: 'Free 1-Day',
    },
    {
      id: 'd-3',
      product: 'Keychron Q1 Max Mechanical',
      store: 'Direct Store',
      originalPrice: '$229',
      dealPrice: '$183',
      savings: '-20%',
      couponCode: 'NEO20',
      badge: 'Code Tested',
    },
  ];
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
  const [browserUrl, setBrowserUrl] = useState('neo://core/standby');
  const [browserLogs, setBrowserLogs] = useState<string[]>([
    'Neo Visor Engine v2.4 online • Headless browser armed',
    'Price & Coupon Radar watching 40+ retail endpoints',
    'Inbox & Package connectors ready in safe sandbox mode',
  ]);
  const [deals, setDeals] = useState<DealCardItem[]>(() => buildDynamicDeals(''));
  const [emails, setEmails] = useState<SimulatedEmailItem[]>(INITIAL_EMAILS);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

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

    if (!onSpendTokens(neoTaskCost, `Neo Mission (${selectedModel.name})`)) {
      return;
    }

    const category = detectCategory(promptText);
    const initialSteps = buildStepsForPrompt(promptText, category);
    const turnId = `neo-${Date.now()}`;

    if (category === 'deals') {
      setStageTab('deals');
      setDeals(buildDynamicDeals(promptText));
      setBrowserUrl(
        `neo://radar/deals?q=${encodeURIComponent(promptText.slice(0, 32))}`
      );
    } else if (category === 'email') {
      setStageTab('inbox');
      setBrowserUrl('neo://inbox/priority-triage');
    } else {
      setStageTab('browser');
      setBrowserUrl(
        `neo://web/search?q=${encodeURIComponent(promptText.slice(0, 38))}`
      );
    }

    setBrowserLogs([
      `[${new Date().toLocaleTimeString()}] Task: "${promptText.slice(0, 54)}"`,
      ...initialSteps.map((s) => `▸ ${s.label} — ${s.detail}`),
    ]);

    const newTurn: NeoTurn = {
      id: turnId,
      userPrompt: promptText,
      assistantContent: '',
      modelName: selectedModel.name,
      servedModelId: selectedModel.upstreamModelId,
      tokenCost: neoTaskCost,
      steps: initialSteps,
      category,
    };

    const nextTurns = [...turns, newTurn];
    setTurns(nextTurns);
    setInput('');
    setIsStreaming(true);

    initialSteps.forEach((step, idx) => {
      setTimeout(() => {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? {
                  ...t,
                  steps: t.steps.map((s) =>
                    s.id === step.id ? { ...s, done: true } : s
                  ),
                }
              : t
          )
        );
      }, 420 * (idx + 1));
    });

    const historyMessages: Message[] = nextTurns.flatMap((t) => {
      const pair: Message[] = [
        {
          id: `${t.id}-u`,
          role: 'user',
          content: t.userPrompt,
          createdAt: Date.now(),
        },
      ];
      if (t.assistantContent) {
        pair.push({
          id: `${t.id}-a`,
          role: 'assistant',
          content: t.assistantContent,
          createdAt: Date.now(),
        });
      }
      return pair;
    });

    const controller = new AbortController();
    abortRef.current = controller;
    let accumulated = '';

    try {
      const result = await streamChatCompletion({
        modelId: selectedModel.id,
        upstreamModelId: selectedModel.upstreamModelId,
        messages: historyMessages,
        gateway,
        customSystemPrompt: NEO_SYSTEM_PROMPT,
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

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
      {/* Ambient Deep Cobalt / Ice-Cyan Spotlight */}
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
              <img
                src="/neo-mark.png"
                alt="Neo"
                className="neo-nav-emblem"
              />
              <span className="neo-wordmark-inline">
                N<span>eo</span>
              </span>
              <span className="neo-online-dot" title="Autonomous Agent Ready" />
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
          STATE 1: NEO HOME COMMAND DECK (OLED Black + Official Neo Logo + Live OS Widgets)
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
              Your autonomous web, shopping &amp; inbox agent. Tell Neo what you need
              done.
            </p>
          </div>

          {/* Spotlight-Style Cyan Omnibar */}
          <div className="neo-omnibar-shell">
            <Search size={18} className="neo-omnibar-icon" />
            <input
              type="text"
              id="neo-command-input"
              className="neo-omnibar-input"
              placeholder="Find the cheapest AirPods Pro, check my urgent emails, plan a trip..."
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
            {/* Widget 1: Deal Radar */}
            <div className="neo-glass-widget">
              <div className="neo-widget-head">
                <span className="neo-widget-kicker">
                  <Tag size={13} />
                  <span>PRICE DROP RADAR</span>
                </span>
                <span className="neo-cyan-tag">3 Live</span>
              </div>
              <div className="neo-widget-list">
                {deals.slice(0, 2).map((d) => (
                  <div key={d.id} className="neo-mini-row">
                    <div>
                      <div className="neo-mini-title">{d.product}</div>
                      <div className="neo-mini-sub">
                        {d.store} • Code <code>{d.couponCode}</code>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="neo-price-highlight">{d.dealPrice}</div>
                      <div className="neo-price-old">{d.originalPrice}</div>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="neo-widget-action"
                onClick={() =>
                  void runMission(
                    'Scan major tech stores right now for the deepest verified headphone & monitor price drops and promo codes.'
                  )
                }
              >
                <span>Scan Live Deals with Neo</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            {/* Widget 2: Inbox Pulse */}
            <div className="neo-glass-widget">
              <div className="neo-widget-head">
                <span className="neo-widget-kicker">
                  <Mail size={13} />
                  <span>INBOX PULSE</span>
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
           STATE 2: ACTIVE MISSION SPLIT STAGE (Timeline Left + Live Device Right)
           ==================================================================== */
        <div className="neo-active-stage">
          <div className="neo-stream-pane">
            <div className="neo-stream-scroll">
              <div className="neo-session-toolbar">
                <span className="neo-session-label">
                  NEO MISSION LOG • {turns.length}{' '}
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
                  placeholder="Give Neo a follow-up task..."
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

          {/* RIGHT PANE: Floating Cobalt-Glass Device Viewport */}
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
                    <span>Browser</span>
                  </button>
                  <button
                    type="button"
                    className={stageTab === 'deals' ? 'active' : ''}
                    onClick={() => setStageTab('deals')}
                  >
                    <Tag size={12} />
                    <span>Deals</span>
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
                        <span>LIVE TELEMETRY</span>
                      </div>
                      <div className="neo-log-lines">
                        {browserLogs.map((l, i) => (
                          <div key={i}>{l}</div>
                        ))}
                      </div>
                    </div>

                    <div className="neo-stage-box">
                      <div className="neo-stage-heading">
                        <Package size={13} color="#38bdf8" />
                        <span>WATCHED DELIVERIES</span>
                      </div>
                      <p className="neo-stage-copy">
                        <strong>Keychron Q1 Max</strong> — Out for delivery via
                        UPS (#1Z999AA101), arriving 2:15 – 4:15 PM.
                      </p>
                    </div>
                  </>
                )}

                {stageTab === 'deals' &&
                  deals.map((deal) => (
                    <div key={deal.id} className="neo-stage-box">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '4px',
                        }}
                      >
                        <span className="neo-store-label">{deal.store}</span>
                        <span className="neo-cyan-tag">{deal.badge}</span>
                      </div>
                      <div className="neo-deal-name">{deal.product}</div>
                      <div className="neo-deal-prices">
                        <span className="neo-price-highlight">
                          {deal.dealPrice}
                        </span>
                        <span className="neo-price-old">
                          {deal.originalPrice}
                        </span>
                        <span className="neo-savings-pill">{deal.savings}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
                        <button
                          type="button"
                          className="neo-ghost-cyan-btn"
                          onClick={() => {
                            void navigator.clipboard.writeText(deal.couponCode);
                            setCopiedCode(deal.id);
                            onToast(`Copied promo code ${deal.couponCode}`);
                            setTimeout(() => setCopiedCode(null), 1500);
                          }}
                        >
                          {copiedCode === deal.id ? (
                            <Check size={12} />
                          ) : (
                            <Copy size={12} />
                          )}
                          <span>{deal.couponCode}</span>
                        </button>
                        <button
                          type="button"
                          className="neo-blue-btn"
                          style={{ flex: 1, justifyContent: 'center' }}
                          onClick={() =>
                            void runMission(
                              `Inspect shipping speed, return policy, and price match options for ${deal.product} at ${deal.store} (${deal.dealPrice} with code ${deal.couponCode}).`
                            )
                          }
                        >
                          <Sparkles size={12} />
                          <span>Verify Offer</span>
                        </button>
                      </div>
                    </div>
                  ))}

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
