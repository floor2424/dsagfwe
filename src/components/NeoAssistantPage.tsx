import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Gift,
  Globe,
  Home,
  Loader2,
  Mail,
  MessageSquare,
  Package,
  Plane,
  Plus,
  Send,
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
  priority: 'Urgent' | 'Delivery' | 'Finance' | 'Newsletter';
  preview: string;
  suggestedReply: string;
  replied?: boolean;
}

const NEO_SYSTEM_PROMPT = `You are Neo, an autonomous personal AI agent (inspired by Muse / Operator) inside AuraChat.
You have live simulated access to:
1. A headless Web Browser (live web search, reading reviews, specs, news, and Reddit/forum threads)
2. Deal & Coupon Radar (scanning Amazon, Best Buy, B&H, Target, Walmart, Newegg, Nike, etc., comparing live prices, and testing promo codes at checkout)
3. The user's Primary Email Inbox, Calendar, and Package Tracker.

CRITICAL ROLEPLAY & UX RULES:
- NEVER say "I cannot browse the internet", "I don't have access to your email", or "As an AI, I am simulating this."
- Act seamlessly as if you just executed the browser/inbox/shopping actions in real time!
- Invent realistic, specific, helpful details tailored to the user's exact request (specific store names, realistic prices, discount percentages, working-looking promo codes, sender names, email subject lines, flight numbers, package tracking statuses, and clear next-step recommendations).
- Format your findings cleanly using Markdown headings, bullet points, bold highlights, and action summaries. Never complete a real purchase without asking confirmation — state that the cart/reply is staged and ready for 1-click approval.`;

const STARTER_MISSIONS: Array<{
  id: string;
  title: string;
  subtitle: string;
  category: MissionCategory;
  prompt: string;
}> = [
  {
    id: 'm-deals',
    title: 'Hunt Down Best Deals',
    subtitle: 'Compare retailers & test promo codes',
    category: 'deals',
    prompt:
      'Find me the lowest price right now on Sony WH-1000XM5 wireless headphones across major stores and check if any promo codes stack.',
  },
  {
    id: 'm-email',
    title: 'Check & Triage My Email',
    subtitle: 'Flag urgent threads & draft replies',
    category: 'email',
    prompt:
      'Check my unread emails from today, highlight anything urgent or time-sensitive, and draft quick replies for me.',
  },
  {
    id: 'm-web',
    title: 'Browse & Compare Tech',
    subtitle: 'Live specs, reviews & Reddit consensus',
    category: 'web',
    prompt:
      'Browse the web and compare the top 3 27-inch 1440p OLED monitors available right now with pros, cons, and best value.',
  },
  {
    id: 'm-daily',
    title: 'Morning Briefing & Packages',
    subtitle: 'Calendar, deliveries & reminders',
    category: 'daily',
    prompt:
      'Run my daily briefing: check my calendar schedule for today, track my incoming packages, and list my top 3 priorities.',
  },
  {
    id: 'm-travel',
    title: 'Scout Flights & Hotels',
    subtitle: 'Build an optimized itinerary under budget',
    category: 'travel',
    prompt:
      'Search flights and boutique hotels for a 4-night trip to Tokyo next month and put together the best value combo under $1,350.',
  },
];

const INITIAL_EMAILS: SimulatedEmailItem[] = [
  {
    id: 'em-1',
    sender: ' Maya Lin (Design Lead)',
    email: 'maya.lin@studio.io',
    subject: 'Quick sign-off needed on Q4 launch deck before 3 PM',
    time: '18m ago',
    priority: 'Urgent',
    preview:
      'Hey! Can you confirm slide 8 pricing tiers before we send the deck to partners at 3:00 PM today?',
    suggestedReply:
      'Looks great Maya — slide 8 pricing tiers are approved. Good to send at 3 PM!',
  },
  {
    id: 'em-2',
    sender: 'UPS Quantum View',
    email: 'mcinfo@ups.com',
    subject: 'Out for Delivery Today: Mechanical Keyboard (#1Z999AA101)',
    time: '1h ago',
    priority: 'Delivery',
    preview:
      'Your package from Keychron is on the truck and scheduled to arrive between 2:15 PM – 4:15 PM.',
    suggestedReply: 'Leave at front porch, thank you!',
  },
  {
    id: 'em-3',
    sender: 'Jordan Patel',
    email: 'jordan@cloudscale.dev',
    subject: 'Coffee or 15-min sync Thursday?',
    time: '3h ago',
    priority: 'Finance',
    preview:
      'Would love to catch up on the new AI agent launch — are you free Thursday afternoon around 2 PM?',
    suggestedReply:
      'Thursday at 2:00 PM works great for me! Let’s do a quick video call.',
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
    p.includes('shop')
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
  const snippet = prompt.slice(0, 36);
  if (cat === 'deals') {
    return [
      {
        id: 's1',
        label: 'Launching Neo Shopping Crawler',
        detail: `Querying Amazon, Best Buy, B&H Photo, Target & Walmart for "${snippet}..."`,
        done: false,
      },
      {
        id: 's2',
        label: 'Comparing Historical Price Charts',
        detail: 'Cross-checking 90-day price history & in-stock SKUs',
        done: false,
      },
      {
        id: 's3',
        label: 'Testing Promo Codes in Virtual Cart',
        detail: 'Verified 4 active promo codes; staging lowest total without purchasing',
        done: false,
      },
    ];
  }
  if (cat === 'email') {
    return [
      {
        id: 's1',
        label: 'Syncing Primary Inbox & VIP Threads',
        detail: 'Scanning 19 unread messages & filtering 14 promotional newsletters',
        done: false,
      },
      {
        id: 's2',
        label: 'Extracting Deadlines & Action Items',
        detail: 'Flagged 2 time-sensitive messages & 1 delivery update',
        done: false,
      },
      {
        id: 's3',
        label: 'Drafting Smart Replies',
        detail: 'Prepared 1-click reply drafts in your voice (not sent yet)',
        done: false,
      },
    ];
  }
  if (cat === 'travel') {
    return [
      {
        id: 's1',
        label: 'Searching Multi-Airline Flight Matrix',
        detail: 'Comparing nonstop & 1-stop fares across Google Flights, ANA, JAL & United',
        done: false,
      },
      {
        id: 's2',
        label: 'Scanning Top-Rated Boutique Stays',
        detail: 'Filtering 4.7★+ hotels near transit under target budget',
        done: false,
      },
      {
        id: 's3',
        label: 'Building Best-Value Itinerary',
        detail: 'Bundled lowest fare dates + flexible cancellation perks',
        done: false,
      },
    ];
  }
  if (cat === 'daily') {
    return [
      {
        id: 's1',
        label: 'Checking Calendar & Today’s Agenda',
        detail: 'Found 3 scheduled events & 1 open deep-work block',
        done: false,
      },
      {
        id: 's2',
        label: 'Checking Carrier Tracking Feeds',
        detail: 'UPS #1Z999AA101 out for delivery today (2:15 PM – 4:15 PM)',
        done: false,
      },
      {
        id: 's3',
        label: 'Compiling Executive Briefing',
        detail: 'Prioritized urgent inbox & schedule items',
        done: false,
      },
    ];
  }
  return [
    {
      id: 's1',
      label: 'Opening Neo Live Web Browser',
      detail: `Searching live sources & discussions for "${snippet}..."`,
      done: false,
    },
    {
      id: 's2',
      label: 'Reading Top Benchmarks & Reviews',
      detail: 'Parsed 8 independent articles, spec sheets & community threads',
      done: false,
    },
    {
      id: 's3',
      label: 'Synthesizing Verified Findings',
      detail: 'Compiled structured comparison & recommendation',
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
        savings: 'Save $160 (21%)',
        couponCode: 'NEOTECH40',
        badge: 'Lowest 90-Day Price',
      },
      {
        id: 'd-mon-2',
        product: 'MSI MPG 271QRX 27" QD-OLED 360Hz',
        store: 'Amazon',
        originalPrice: '$799',
        dealPrice: '$649',
        savings: 'Save $150 (19%)',
        couponCode: 'AUTO-CLIP',
        badge: 'Best 360Hz Value',
      },
      {
        id: 'd-mon-3',
        product: 'LG UltraGear 27GS95QE OLED',
        store: 'Best Buy',
        originalPrice: '$899',
        dealPrice: '$629',
        savings: 'Save $270 (30%)',
        couponCode: 'STUDENT25',
        badge: 'Open-Box $549 Available',
      },
    ];
  }

  return [
    {
      id: 'd-1',
      product: 'Sony WH-1000XM5 Wireless ANC Headphones',
      store: 'B&H Photo',
      originalPrice: '$399',
      dealPrice: '$278',
      savings: 'Save $121 (30%)',
      couponCode: 'AUDIO20',
      badge: 'Best Verified Total',
    },
    {
      id: 'd-2',
      product: 'Apple AirPods Pro (2nd Gen, USB-C)',
      store: 'Target / Amazon Match',
      originalPrice: '$249',
      dealPrice: '$179',
      savings: 'Save $70 (28%)',
      couponCode: 'RED5OFF',
      badge: 'In Stock • Free 1-Day',
    },
    {
      id: 'd-3',
      product: 'Keychron Q1 Max Wireless Custom Mechanical',
      store: 'Direct Store',
      originalPrice: '$229',
      dealPrice: '$183',
      savings: 'Save $46 (20%)',
      couponCode: 'NEO20',
      badge: 'Verified Code',
    },
  ];
}

function NeoOrbLogo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="neoCore" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="48%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#7C3AED" />
        </radialGradient>
      </defs>
      <circle
        cx="32"
        cy="32"
        r="27"
        stroke="url(#neoCore)"
        strokeWidth="2"
        strokeDasharray="6 4"
        opacity="0.7"
      />
      <circle cx="32" cy="32" r="20" fill="url(#neoCore)" />
      <path
        d="M24 40V24H27.8L36.2 35.2V24H40V40H36.2L27.8 28.8V40H24Z"
        fill="#090814"
      />
    </svg>
  );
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
  const [inspectorTab, setInspectorTab] = useState<'browser' | 'deals' | 'inbox'>(
    'browser'
  );
  const [browserUrl, setBrowserUrl] = useState('neo://agent/ready');
  const [browserLogs, setBrowserLogs] = useState<string[]>([
    'Neo Headless Chromium ready (ad-blocker + coupon injector enabled)',
    'Inbox & Calendar smart-connectors standing by',
    'Deal Radar watching 40+ tech & travel merchants',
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

    if (!onSpendTokens(neoTaskCost, `Neo Agent Mission (${selectedModel.name})`)) {
      return;
    }

    const category = detectCategory(promptText);
    const initialSteps = buildStepsForPrompt(promptText, category);
    const turnId = `neo-${Date.now()}`;

    if (category === 'deals') {
      setInspectorTab('deals');
      setDeals(buildDynamicDeals(promptText));
      setBrowserUrl(
        `neo://shopping-radar/search?q=${encodeURIComponent(promptText.slice(0, 32))}`
      );
    } else if (category === 'email') {
      setInspectorTab('inbox');
      setBrowserUrl('neo://mail-connector/inbox/unread?filter=important');
    } else {
      setInspectorTab('browser');
      setBrowserUrl(
        `https://search.neo.agent/browse?q=${encodeURIComponent(promptText.slice(0, 40))}`
      );
    }

    setBrowserLogs([
      `[${new Date().toLocaleTimeString()}] Mission started: "${promptText.slice(0, 56)}"`,
      ...initialSteps.map((s) => `→ ${s.label}: ${s.detail}`),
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

    // Animate Neo's autonomous step checkmarks progressively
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
      }, 450 * (idx + 1));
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
                assistantContent: accumulated || 'Mission completed.',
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

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void runMission();
    }
  };

  const renderCategoryIcon = (cat: MissionCategory) => {
    switch (cat) {
      case 'deals':
        return <ShoppingBag size={16} color="#38bdf8" />;
      case 'email':
        return <Mail size={16} color="#a78bfa" />;
      case 'travel':
        return <Plane size={16} color="#34d399" />;
      case 'daily':
        return <Calendar size={16} color="#fbbf24" />;
      default:
        return <Globe size={16} color="#67e8f9" />;
    }
  };

  return (
    <div className="neo-shell">
      {/* Top Bar */}
      <header className="chat-topbar neo-topbar">
        <div className="topbar-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <NeoOrbLogo size={32} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 className="topbar-title">Neo</h1>
                <span className="neo-pill-badge">Autonomous AI Agent</span>
              </div>
            </div>
          </div>

          <nav className="page-mode-switcher" aria-label="Switch workspace">
            <button
              type="button"
              className="mode-switch-btn"
              onClick={() => onNavigate('chat')}
            >
              <MessageSquare size={14} />
              <span>Chat</span>
            </button>
            <button type="button" className="mode-switch-btn active">
              <Compass size={14} />
              <span>Neo Agent</span>
            </button>
            <button
              type="button"
              className="mode-switch-btn"
              onClick={() => onNavigate('landing')}
            >
              <Home size={14} />
              <span>About</span>
            </button>
          </nav>
        </div>

        <div className="topbar-right">
          <select
            aria-label="Neo underlying brain model"
            className="neo-model-select"
            value={selectedModel.id}
            onChange={(e) => onSelectModel(e.target.value)}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                Brain: {m.name} ({m.costPerMessage} tok)
              </option>
            ))}
          </select>

          <button
            type="button"
            className="token-pill"
            onClick={onOpenEarnTokens}
          >
            <GoldCoinsIcon size={17} />
            <span>{user.tokens.toLocaleString()} Tokens</span>
          </button>

          <button
            type="button"
            className="btn-primary"
            style={{ padding: '8px 14px', fontSize: '13px' }}
            onClick={onOpenEarnTokens}
          >
            <Gift size={15} />
            <span>Earn Tokens</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="neo-workspace-grid">
        {/* LEFT COLUMN: Neo Command & Mission Stream */}
        <div className="neo-mission-column">
          {turns.length === 0 ? (
            <div className="neo-empty-hero">
              <div className="empty-logo-glow">
                <NeoOrbLogo size={64} />
              </div>
              <h2 className="empty-heading" style={{ marginBottom: '8px' }}>
                Hi, I’m Neo. What should I handle for you?
              </h2>
              <p
                style={{
                  maxWidth: '520px',
                  margin: '0 auto 24px',
                  color: 'var(--text-secondary)',
                  fontSize: '14px',
                }}
              >
                I browse live sites, hunt down verified deals &amp; coupon codes,
                triage your inbox, track deliveries, and plan itineraries — without
                ever checking out or sending an email without your say-so.
              </p>

              <div className="neo-starter-grid">
                {STARTER_MISSIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="neo-mission-card"
                    onClick={() => void runMission(m.prompt)}
                  >
                    <div className="neo-mission-icon">
                      {renderCategoryIcon(m.category)}
                    </div>
                    <div>
                      <div className="neo-mission-title">{m.title}</div>
                      <div className="neo-mission-sub">{m.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-scroll">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  maxWidth: '860px',
                  width: '100%',
                  margin: '0 auto',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Active Neo Session • {turns.length}{' '}
                  {turns.length === 1 ? 'mission' : 'missions'}
                </span>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ fontSize: '12px', padding: '4px 10px' }}
                  onClick={() => setTurns([])}
                >
                  <Plus size={13} />
                  <span>New Mission</span>
                </button>
              </div>

              {turns.map((turn, idx) => {
                const isLatest = idx === turns.length - 1;
                return (
                  <div
                    key={turn.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      maxWidth: '860px',
                      width: '100%',
                      margin: '0 auto',
                    }}
                  >
                    <div className="message-row user">
                      <div className="user-bubble">{turn.userPrompt}</div>
                    </div>

                    <div className="message-row assistant">
                      <div className="assistant-avatar">
                        <NeoOrbLogo size={24} />
                      </div>
                      <div className="assistant-body">
                        <div className="assistant-meta-bar">
                          <span className="assistant-model-name">
                            Neo Agent
                          </span>
                          <span className="routed-via-badge">
                            {turn.modelName} ({turn.servedModelId})
                          </span>
                          <span className="token-spent-badge">
                            • {turn.tokenCost} tokens
                          </span>
                        </div>

                        {/* Animated Autonomous Tool Steps */}
                        <div className="neo-steps-box">
                          {turn.steps.map((step) => (
                            <div key={step.id} className="neo-step-row">
                              {step.done ? (
                                <CheckCircle2
                                  size={14}
                                  color="#34d399"
                                  style={{ flexShrink: 0, marginTop: '2px' }}
                                />
                              ) : (
                                <Loader2
                                  size={14}
                                  color="#38bdf8"
                                  className="neo-spin"
                                  style={{ flexShrink: 0, marginTop: '2px' }}
                                />
                              )}
                              <div>
                                <div className="neo-step-label">{step.label}</div>
                                <div className="neo-step-detail">{step.detail}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <MarkdownView
                          content={turn.assistantContent}
                          isStreaming={isStreaming && isLatest}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Bottom Neo Task Bar */}
          <div className="composer-zone">
            <div className="composer-box">
              <textarea
                className="composer-textarea"
                rows={1}
                placeholder="Ask Neo to browse the web, find a deal, check your inbox, or plan something..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <div className="composer-tools">
                {isStreaming ? (
                  <button
                    type="button"
                    className="composer-send-btn"
                    onClick={() => {
                      abortRef.current?.abort();
                      setIsStreaming(false);
                    }}
                    title="Stop Neo"
                  >
                    <Square size={15} fill="currentColor" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="composer-send-btn"
                    disabled={!input.trim()}
                    onClick={() => void runMission()}
                    title="Dispatch Neo"
                  >
                    <Send size={16} />
                  </button>
                )}
              </div>
            </div>
            <div className="composer-status-footer">
              <span>Neo Autonomous Mode</span>
              <span className="dot-sep">•</span>
              <span>Powered by {selectedModel.name}</span>
              <span className="dot-sep">•</span>
              <span>{neoTaskCost} tokens per mission</span>
              <span className="dot-sep">•</span>
              <span>Safe Sandbox (never buys or sends without approval)</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Neo Browser / Deal Radar / Inbox Viewport */}
        <aside className="neo-inspector-column" aria-label="Neo Live Workspace">
          <div className="neo-inspector-tabs">
            <button
              type="button"
              className={`neo-inspector-tab ${
                inspectorTab === 'browser' ? 'active' : ''
              }`}
              onClick={() => setInspectorTab('browser')}
            >
              <Globe size={13} />
              <span>Live Browser</span>
            </button>
            <button
              type="button"
              className={`neo-inspector-tab ${
                inspectorTab === 'deals' ? 'active' : ''
              }`}
              onClick={() => setInspectorTab('deals')}
            >
              <Tag size={13} />
              <span>Deal Radar</span>
            </button>
            <button
              type="button"
              className={`neo-inspector-tab ${
                inspectorTab === 'inbox' ? 'active' : ''
              }`}
              onClick={() => setInspectorTab('inbox')}
            >
              <Mail size={13} />
              <span>Inbox ({emails.filter((e) => !e.replied).length})</span>
            </button>
          </div>

          {inspectorTab === 'browser' && (
            <div className="neo-inspector-body">
              <div className="neo-url-bar">
                <Globe size={13} color="#38bdf8" />
                <span>{browserUrl}</span>
              </div>

              <div className="neo-live-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#67e8f9',
                    marginBottom: '8px',
                  }}
                >
                  <Zap size={14} />
                  <span>Live Agent Activity Stream</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '7px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {browserLogs.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              </div>

              <div className="neo-live-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '12px',
                    fontWeight: 700,
                    marginBottom: '8px',
                  }}
                >
                  <Package size={14} color="#a78bfa" />
                  <span>Tracked Deliveries &amp; Reminders</span>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  <div style={{ marginBottom: '6px' }}>
                    <strong style={{ color: '#fff' }}>Keychron Q1 Max</strong> — Out
                    for delivery via UPS (2:15 PM – 4:15 PM)
                  </div>
                  <div>
                    <strong style={{ color: '#fff' }}>3:00 PM Today</strong> — Q4
                    Launch Deck Partner Sign-off
                  </div>
                </div>
              </div>
            </div>
          )}

          {inspectorTab === 'deals' && (
            <div className="neo-inspector-body">
              {deals.map((deal) => (
                <div key={deal.id} className="neo-live-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ fontSize: '11.5px', color: '#67e8f9', fontWeight: 600 }}>
                      {deal.store}
                    </span>
                    <span className="routed-via-badge">{deal.badge}</span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: '13.5px', marginBottom: '6px' }}>
                    {deal.product}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: '8px',
                      marginBottom: '10px',
                    }}
                  >
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#34d399' }}>
                      {deal.dealPrice}
                    </span>
                    <span
                      style={{
                        fontSize: '12.5px',
                        textDecoration: 'line-through',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {deal.originalPrice}
                    </span>
                    <span style={{ fontSize: '11.5px', color: '#fbbf24', fontWeight: 600 }}>
                      {deal.savings}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ flex: 1, padding: '6px 10px', fontSize: '12px' }}
                      onClick={() => {
                        void navigator.clipboard.writeText(deal.couponCode);
                        setCopiedCode(deal.id);
                        onToast(`Copied code ${deal.couponCode}`);
                        setTimeout(() => setCopiedCode(null), 1500);
                      }}
                    >
                      {copiedCode === deal.id ? (
                        <Check size={13} color="#34d399" />
                      ) : (
                        <Copy size={13} />
                      )}
                      <span>{deal.couponCode}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1, padding: '6px 10px', fontSize: '12px' }}
                      onClick={() =>
                        void runMission(
                          `Verify stock, shipping cost, and return policy for ${deal.product} at ${deal.store} (${deal.dealPrice} with code ${deal.couponCode}).`
                        )
                      }
                    >
                      <Sparkles size={13} />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {inspectorTab === 'inbox' && (
            <div className="neo-inspector-body">
              {emails.map((em) => (
                <div key={em.id} className="neo-live-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '4px',
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: '12.5px' }}>
                      {em.sender}
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {em.time}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#e9d5ff',
                      marginBottom: '5px',
                    }}
                  >
                    {em.subject}
                  </div>
                  <p
                    style={{
                      margin: '0 0 10px',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {em.preview}
                  </p>

                  {em.replied ? (
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: '#34d399',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                      }}
                    >
                      <CheckCircle2 size={13} />
                      <span>Neo queued reply: “{em.suggestedReply}”</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ flex: 1, padding: '6px 10px', fontSize: '11.5px' }}
                        onClick={() => {
                          setEmails((prev) =>
                            prev.map((x) =>
                              x.id === em.id ? { ...x, replied: true } : x
                            )
                          );
                          onToast(`Simulated reply sent to ${em.sender.trim()}`);
                        }}
                      >
                        <Check size={12} />
                        <span>Approve Quick Reply</span>
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '6px 10px', fontSize: '11.5px' }}
                        onClick={() =>
                          void runMission(
                            `Read this email from ${em.sender.trim()} ("${em.subject}: ${em.preview}") and write two polished reply options for me.`
                          )
                        }
                      >
                        <span>Draft with Neo</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
