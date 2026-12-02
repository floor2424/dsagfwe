import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  FileText,
  Gift,
  Home,
  Image as ImageIcon,
  Lightbulb,
  Menu,
  MessageSquare,
  Paperclip,
  PenLine,
  Plus,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import {
  AuraPrismLogo,
  GoldCoinsIcon,
  ModelBrandBadge,
} from './components/BrandIcons';
import { EarnTokensModal } from './components/EarnTokensModal';
import { GatewayModal } from './components/GatewayModal';
import { LandingPage } from './components/LandingPage';
import { MarkdownView } from './components/MarkdownView';
import { NeoAssistantPage } from './components/NeoAssistantPage';
import { fetchGatewayStatus, streamChatCompletion } from './services/chatClient';
import {
  DEFAULT_MODELS,
  formatRealModelName,
  inferBrandFromModelId,
  QUICK_PROMPTS,
} from './services/models';
import {
  getOrInitActiveAccount,
  loadConversations,
  loadGatewaySettings,
  saveConversations,
  saveGatewaySettings,
  saveUserAccount,
} from './services/storageAndAuth';
import type {
  Attachment,
  Conversation,
  GatewayLiveStatus,
  GatewaySettings,
  Message,
  ModelOption,
  UserAccount,
} from './types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function groupConversationsByDate(chats: Conversation[]) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const yesterdayMs = todayMs - 24 * 3600 * 1000;

  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const earlier: Conversation[] = [];

  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
  for (const chat of sorted) {
    if (chat.updatedAt >= todayMs) {
      today.push(chat);
    } else if (chat.updatedAt >= yesterdayMs) {
      yesterday.push(chat);
    } else {
      earlier.push(chat);
    }
  }

  const groups: Array<{ label: string; items: Conversation[] }> = [];
  if (today.length > 0) groups.push({ label: 'Today', items: today });
  if (yesterday.length > 0) groups.push({ label: 'Yesterday', items: yesterday });
  if (earlier.length > 0) groups.push({ label: 'Earlier', items: earlier });
  return groups;
}

export function App() {
  const [view, setView] = useState<'landing' | 'chat' | 'neo'>(() => {
    if (window.location.hash === '#landing') return 'landing';
    if (window.location.hash === '#neo') return 'neo';
    return 'chat';
  });

  const navigateTo = (nextView: 'landing' | 'chat' | 'neo') => {
    window.location.hash = `#${nextView}`;
    setView(nextView);
  };

  const [user, setUser] = useState<UserAccount>(() => getOrInitActiveAccount());
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations(getOrInitActiveAccount().id)
  );
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [sidebarFilter, setSidebarFilter] = useState<
    'all' | 'favorites' | 'archived'
  >('all');
  const [selectedModelId, setSelectedModelId] = useState<string>(
    DEFAULT_MODELS[0].id
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Composer & Streaming State
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Modals & Toasts
  const [showEarnModal, setShowEarnModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Gateway settings & live status
  const [gateway, setGateway] = useState<GatewaySettings>(() =>
    loadGatewaySettings()
  );
  const [gatewayStatus, setGatewayStatus] = useState<GatewayLiveStatus | null>(
    null
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const modelStripRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    void fetchGatewayStatus(gateway).then(setGatewayStatus);
  }, [gateway]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversations, activeChatId, isStreaming]);

  // Real available models (sorted by intelligenceRank ascending — smartest first)
  const availableModels: ModelOption[] = useMemo(() => {
    const base =
      gatewayStatus?.activeModels && gatewayStatus.activeModels.length > 0
        ? gatewayStatus.activeModels
        : DEFAULT_MODELS;

    return [...base]
      .sort((a, b) => (a.intelligenceRank ?? 999) - (b.intelligenceRank ?? 999))
      .map((m) => {
        const customId = gateway.modelOverrides[m.id]?.trim();
        if (!customId) return m;
        return {
          ...m,
          name: formatRealModelName(customId),
          upstreamModelId: customId,
          brand: inferBrandFromModelId(customId),
        };
      });
  }, [gatewayStatus, gateway.modelOverrides]);

  const selectedModel = useMemo(
    () =>
      availableModels.find((m) => m.id === selectedModelId) ||
      availableModels[0] ||
      DEFAULT_MODELS[0],
    [availableModels, selectedModelId]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeChatId) || null,
    [conversations, activeChatId]
  );

  const filteredConversations = useMemo(() => {
    if (sidebarFilter === 'favorites') {
      return conversations.filter((c) => c.favorite && !c.archived);
    }
    if (sidebarFilter === 'archived') {
      return conversations.filter((c) => c.archived);
    }
    return conversations.filter((c) => !c.archived);
  }, [conversations, sidebarFilter]);

  const groupedHistory = useMemo(
    () => groupConversationsByDate(filteredConversations),
    [filteredConversations]
  );

  const persistChats = (next: Conversation[]) => {
    setConversations(next);
    saveConversations(user.id, next);
  };

  const persistUser = (next: UserAccount) => {
    setUser(next);
    saveUserAccount(next);
  };

  const handleCreditTokens = (
    amount: number,
    label: string,
    source: 'ad' | 'survey' | 'daily' | 'promo',
    extraUpdate?: Partial<UserAccount>
  ) => {
    const updated: UserAccount = {
      ...user,
      ...(extraUpdate || {}),
      tokens: user.tokens + amount,
      ledger: [
        {
          id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          delta: amount,
          createdAt: Date.now(),
          source,
        },
        ...user.ledger,
      ],
    };
    persistUser(updated);
    showToast(`+${amount} Tokens earned! (${label})`);
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setInputText('');
    setAttachments([]);
    setMobileSidebarOpen(false);
    textareaRef.current?.focus();
  };

  const handleToggleFavorite = (chatId: string) => {
    persistChats(
      conversations.map((c) =>
        c.id === chatId ? { ...c, favorite: !c.favorite } : c
      )
    );
  };

  const handleToggleArchive = (chatId: string) => {
    persistChats(
      conversations.map((c) =>
        c.id === chatId ? { ...c, archived: !c.archived } : c
      )
    );
    if (activeChatId === chatId) {
      setActiveChatId(null);
    }
  };

  const handleDeleteChat = (chatId: string) => {
    persistChats(conversations.filter((c) => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
    }
  };

  const handleFileAttach = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const added: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        added.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          kind: 'image',
          mimeType: file.type,
          content: dataUrl,
          sizeLabel: formatBytes(file.size),
        });
      } else {
        const text = await file.text();
        added.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          kind: 'file',
          mimeType: file.type || 'text/plain',
          content: text,
          sizeLabel: formatBytes(file.size),
        });
      }
    }
    setAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  };

  const sendPrompt = async (overridePrompt?: string) => {
    const promptText = (overridePrompt ?? inputText).trim();
    if ((!promptText && attachments.length === 0) || isStreaming) return;

    const cost = selectedModel.costPerMessage;
    if (user.tokens < cost) {
      setShowEarnModal(true);
      showToast(
        `Need ${cost} tokens for ${selectedModel.name}. Watch a quick ad or take a survey!`
      );
      return;
    }

    const updatedUser: UserAccount = {
      ...user,
      tokens: user.tokens - cost,
      ledger: [
        {
          id: `led-chat-${Date.now()}`,
          label: `Chat with ${selectedModel.name}`,
          delta: -cost,
          createdAt: Date.now(),
          source: 'chat',
        },
        ...user.ledger,
      ],
    };
    persistUser(updatedUser);

    const userMessage: Message = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: promptText || 'Analyze the attached file(s).',
      createdAt: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const assistantMsgId = `msg-a-${Date.now() + 1}`;
    const placeholderAssistant: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      createdAt: Date.now() + 1,
      modelId: selectedModel.id,
      modelName: selectedModel.name,
      servedModelId: selectedModel.upstreamModelId,
      tokenCost: cost,
    };

    let targetChatId = activeChatId;
    let baseMessages: Message[] = [];
    let updatedList: Conversation[];

    if (!targetChatId) {
      targetChatId = `chat-${Date.now()}`;
      const derivedTitle =
        (promptText || attachments[0]?.name || 'New Conversation').slice(0, 42);
      const newChat: Conversation = {
        id: targetChatId,
        title: derivedTitle,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        favorite: false,
        archived: false,
        modelId: selectedModel.id,
        messages: [userMessage, placeholderAssistant],
      };
      baseMessages = [userMessage];
      updatedList = [newChat, ...conversations];
      setActiveChatId(targetChatId);
    } else {
      const existing = conversations.find((c) => c.id === targetChatId);
      baseMessages = [...(existing?.messages || []), userMessage];
      updatedList = conversations.map((c) =>
        c.id === targetChatId
          ? {
              ...c,
              updatedAt: Date.now(),
              modelId: selectedModel.id,
              messages: [...c.messages, userMessage, placeholderAssistant],
            }
          : c
      );
    }

    persistChats(updatedList);
    setInputText('');
    setAttachments([]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let accumulated = '';

    try {
      const result = await streamChatCompletion({
        modelId: selectedModel.id,
        upstreamModelId: selectedModel.upstreamModelId,
        messages: baseMessages,
        gateway,
        signal: controller.signal,
        onDelta: (delta, realModelName, realModelId) => {
          accumulated += delta;
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetChatId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsgId
                        ? {
                            ...m,
                            content: accumulated,
                            modelName: realModelName || m.modelName,
                            servedModelId: realModelId || m.servedModelId,
                          }
                        : m
                    ),
                  }
                : c
            )
          );
        },
      });

      setConversations((prev) => {
        const finalized = prev.map((c) =>
          c.id === targetChatId
            ? {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: accumulated || '(No response text returned)',
                        modelName: result.servedModelName || m.modelName,
                        servedModelId: result.servedModelId || m.servedModelId,
                        routedVia: result.routedVia,
                      }
                    : m
                ),
              }
            : c
        );
        saveConversations(updatedUser.id, finalized);
        return finalized;
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        const errText =
          err instanceof Error ? err.message : 'Connection interrupted';
        setConversations((prev) => {
          const failed = prev.map((c) =>
            c.id === targetChatId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          content:
                            accumulated ||
                            `**Router Notice:** ${errText}. Check **FreeLLMAPI Gateway** in the bottom-left sidebar to verify your endpoint or free API keys.`,
                        }
                      : m
                  ),
                }
              : c
          );
          saveConversations(updatedUser.id, failed);
          return failed;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerateLast = () => {
    if (!activeConversation || isStreaming) return;
    const msgs = activeConversation.messages;
    const lastUserIdx = [...msgs]
      .map((m, i) => ({ role: m.role, i }))
      .reverse()
      .find((x) => x.role === 'user')?.i;
    if (lastUserIdx === undefined) return;

    const lastUserMsg = msgs[lastUserIdx];
    const trimmed = msgs.slice(0, lastUserIdx);
    persistChats(
      conversations.map((c) =>
        c.id === activeConversation.id ? { ...c, messages: trimmed } : c
      )
    );
    setTimeout(() => {
      void sendPrompt(lastUserMsg.content);
    }, 20);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt();
    }
  };

  const renderQuickPromptIcon = (icon: 'pen' | 'code' | 'chart' | 'bulb') => {
    switch (icon) {
      case 'pen':
        return <PenLine size={14} color="#c4b5fd" />;
      case 'code':
        return <Code2 size={14} color="#c4b5fd" />;
      case 'chart':
        return <BarChart3 size={14} color="#c4b5fd" />;
      case 'bulb':
        return <Lightbulb size={14} color="#c4b5fd" />;
    }
  };

  const gatewayOnline = Boolean(gatewayStatus?.ok);

  const handleSpendNeoTokens = (cost: number, label: string): boolean => {
    if (user.tokens < cost) {
      setShowEarnModal(true);
      showToast(
        `Need ${cost} tokens for Neo. Watch a quick ad or take a survey!`
      );
      return false;
    }
    const updated: UserAccount = {
      ...user,
      tokens: user.tokens - cost,
      ledger: [
        {
          id: `led-neo-${Date.now()}`,
          label,
          delta: -cost,
          createdAt: Date.now(),
          source: 'chat',
        },
        ...user.ledger,
      ],
    };
    persistUser(updated);
    return true;
  };

  if (view === 'neo') {
    return (
      <>
        <NeoAssistantPage
          user={user}
          models={availableModels}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModelId}
          gateway={gateway}
          onSpendTokens={handleSpendNeoTokens}
          onOpenEarnTokens={() => setShowEarnModal(true)}
          onNavigate={navigateTo}
          onToast={showToast}
        />

        {showEarnModal && (
          <EarnTokensModal
            user={user}
            onClose={() => setShowEarnModal(false)}
            onCreditTokens={handleCreditTokens}
          />
        )}

        {showAuthModal && (
          <AuthModal
            user={user}
            conversations={conversations}
            onClose={() => setShowAuthModal(false)}
            onAuthenticated={(acc, imported) => {
              setUser(acc);
              setConversations(imported || loadConversations(acc.id));
              setActiveChatId(null);
            }}
            onToast={showToast}
          />
        )}

        {showGatewayModal && (
          <GatewayModal
            settings={gateway}
            status={gatewayStatus}
            models={availableModels}
            onClose={() => setShowGatewayModal(false)}
            onSave={(next, refreshed) => {
              setGateway(next);
              saveGatewaySettings(next);
              setGatewayStatus(refreshed);
              setShowGatewayModal(false);
              showToast('FreeLLMAPI Gateway configuration saved');
            }}
          />
        )}

        {toast && (
          <div className="toast-banner" role="status">
            <Sparkles size={16} color="#fbbf24" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          user={user}
          models={availableModels}
          onStartChatting={(modelId) => {
            if (modelId) setSelectedModelId(modelId);
            navigateTo('chat');
          }}
          onOpenNeo={() => navigateTo('neo')}
          onOpenEarnTokens={() => setShowEarnModal(true)}
          onOpenAuth={() => setShowAuthModal(true)}
          onOpenGateway={() => setShowGatewayModal(true)}
        />

        {showEarnModal && (
          <EarnTokensModal
            user={user}
            onClose={() => setShowEarnModal(false)}
            onCreditTokens={handleCreditTokens}
          />
        )}

        {showAuthModal && (
          <AuthModal
            user={user}
            conversations={conversations}
            onClose={() => setShowAuthModal(false)}
            onAuthenticated={(acc, imported) => {
              setUser(acc);
              setConversations(imported || loadConversations(acc.id));
              setActiveChatId(null);
            }}
            onToast={showToast}
          />
        )}

        {showGatewayModal && (
          <GatewayModal
            settings={gateway}
            status={gatewayStatus}
            models={availableModels}
            onClose={() => setShowGatewayModal(false)}
            onSave={(next, refreshed) => {
              setGateway(next);
              saveGatewaySettings(next);
              setGatewayStatus(refreshed);
              setShowGatewayModal(false);
              showToast('FreeLLMAPI Gateway configuration saved');
            }}
          />
        )}

        {toast && (
          <div className="toast-banner" role="status">
            <Sparkles size={16} color="#fbbf24" />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="workspace-shell">
      {mobileSidebarOpen && (
        <div
          className="sidebar-scrim"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* ====================================================================
          LEFT SIDEBAR
          ==================================================================== */}
      <aside className={`chat-sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <button
            type="button"
            className="btn-primary new-chat-btn"
            onClick={handleNewChat}
            id="sidebar-new-chat-btn"
          >
            <Plus size={17} strokeWidth={2.5} />
            <span>New Chat</span>
          </button>

          <nav className="sidebar-nav-filters" aria-label="Chat filters">
            <button
              type="button"
              className={`sidebar-filter-btn ${
                sidebarFilter === 'all' ? 'active' : ''
              }`}
              onClick={() => setSidebarFilter('all')}
            >
              <span className="filter-left">
                <MessageSquare size={15} />
                <span>All Chats</span>
              </span>
              <span className="sidebar-filter-count">
                {conversations.filter((c) => !c.archived).length}
              </span>
            </button>

            <button
              type="button"
              className={`sidebar-filter-btn ${
                sidebarFilter === 'favorites' ? 'active' : ''
              }`}
              onClick={() => setSidebarFilter('favorites')}
            >
              <span className="filter-left">
                <Star size={15} />
                <span>Favorites</span>
              </span>
              <span className="sidebar-filter-count">
                {conversations.filter((c) => c.favorite && !c.archived).length}
              </span>
            </button>

            <button
              type="button"
              className={`sidebar-filter-btn ${
                sidebarFilter === 'archived' ? 'active' : ''
              }`}
              onClick={() => setSidebarFilter('archived')}
            >
              <span className="filter-left">
                <Archive size={15} />
                <span>Archived</span>
              </span>
              <span className="sidebar-filter-count">
                {conversations.filter((c) => c.archived).length}
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-divider" />

        <div className="sidebar-history">
          {groupedHistory.length === 0 ? (
            <p
              style={{
                padding: '12px 10px',
                fontSize: '12.5px',
                color: 'var(--text-muted)',
                textAlign: 'center',
              }}
            >
              No conversations in {sidebarFilter} yet.
            </p>
          ) : (
            groupedHistory.map((group) => (
              <div key={group.label}>
                <div className="history-group-label">{group.label}</div>
                <div className="history-group-items">
                  {group.items.map((chat) => {
                    const isActive = chat.id === activeChatId;
                    return (
                      <div
                        key={chat.id}
                        className={`history-item ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          setActiveChatId(chat.id);
                          if (chat.modelId) setSelectedModelId(chat.modelId);
                          setMobileSidebarOpen(false);
                        }}
                      >
                        <div className="history-item-main">
                          <MessageSquare
                            size={14}
                            style={{ flexShrink: 0, opacity: 0.72 }}
                          />
                          <span className="history-item-title">
                            {chat.title}
                          </span>
                        </div>

                        <div
                          className="history-item-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className={`icon-mini-btn ${
                              chat.favorite ? 'favorited' : ''
                            }`}
                            title={
                              chat.favorite
                                ? 'Remove from Favorites'
                                : 'Add to Favorites'
                            }
                            onClick={() => handleToggleFavorite(chat.id)}
                          >
                            <Star
                              size={13}
                              fill={chat.favorite ? 'currentColor' : 'none'}
                            />
                          </button>

                          <button
                            type="button"
                            className="icon-mini-btn"
                            title={chat.archived ? 'Unarchive' : 'Archive'}
                            onClick={() => handleToggleArchive(chat.id)}
                          >
                            {chat.archived ? (
                              <ArchiveRestore size={13} />
                            ) : (
                              <Archive size={13} />
                            )}
                          </button>

                          <button
                            type="button"
                            className="icon-mini-btn"
                            title="Delete conversation"
                            onClick={() => handleDeleteChat(chat.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="gateway-status-btn"
            onClick={() => setShowGatewayModal(true)}
            id="open-gateway-settings-btn"
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className={`status-dot ${gatewayOnline ? 'online' : 'fallback'}`}
              />
              <span>
                {gatewayStatus?.mode === 'freellmapi-live'
                  ? 'FreeLLMAPI Connected'
                  : gatewayStatus?.mode === 'serverless-pool'
                    ? `Free Pool (${gatewayStatus.configuredProviders.length} keys)`
                    : 'FreeLLM Keyless Live'}
              </span>
            </span>
            <Settings2 size={14} />
          </button>

          <div className="sidebar-user-row">
            <div className="user-badge">
              <div className="user-avatar">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="user-meta">
                <div className="user-name">{user.name}</div>
                <div className="user-sub">
                  {user.isGuest ? 'Guest • Local Session' : user.email}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '5px 9px', fontSize: '12px' }}
              onClick={() => setShowAuthModal(true)}
            >
              {user.isGuest ? 'Sign Up' : 'Account'}
            </button>
          </div>
        </div>
      </aside>

      {/* ====================================================================
          MAIN CHAT WORKSPACE
          ==================================================================== */}
      <div className="chat-main">
        <header className="chat-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-mini-btn mobile-menu-btn"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <h1 className="topbar-title">Chat</h1>

            <nav className="page-mode-switcher" aria-label="Switch workspace">
              <button type="button" className="mode-switch-btn active">
                <MessageSquare size={14} />
                <span>Chat</span>
              </button>
              <button
                type="button"
                id="open-neo-page-btn"
                className="mode-switch-btn"
                onClick={() => navigateTo('neo')}
              >
                <img
                  src="/neo-mark.png"
                  alt=""
                  style={{ width: 16, height: 16, borderRadius: '50%', mixBlendMode: 'lighten' }}
                />
                <span>Neo</span>
              </button>
              <button
                type="button"
                className="mode-switch-btn"
                onClick={() => navigateTo('landing')}
              >
                <Home size={14} />
                <span>About</span>
              </button>
            </nav>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="token-pill"
              onClick={() => setShowEarnModal(true)}
              id="topbar-token-balance-btn"
            >
              <GoldCoinsIcon size={17} />
              <span>{user.tokens.toLocaleString()} Tokens</span>
            </button>

            <button
              type="button"
              className="btn-primary"
              style={{ padding: '8px 15px', fontSize: '13.5px' }}
              onClick={() => setShowEarnModal(true)}
              id="topbar-earn-tokens-btn"
            >
              <Gift size={15} />
              <span>Earn Tokens</span>
            </button>
          </div>
        </header>

        {/* Real Model Selector Cards (Sorted by Intelligence, Scrollable) */}
        <section
          className="model-selector-section"
          aria-label="Select AI Model"
        >
          <div className="model-selector-header">
            <div className="model-selector-label">
              Select a model{' '}
              <span>
                ({availableModels.length} active • sorted by intelligence • scroll for more)
              </span>
            </div>
            <button
              type="button"
              className="btn-ghost"
              style={{ padding: '4px 8px', fontSize: '12px' }}
              onClick={() => setShowGatewayModal(true)}
            >
              <Settings2 size={13} />
              <span>Configure FreeLLMAPI &amp; Keys</span>
            </button>
          </div>

          <div className="model-cards-scroll-wrap">
            {availableModels.length > 4 && (
              <button
                type="button"
                className="model-scroll-arrow"
                aria-label="Scroll models left"
                onClick={() =>
                  modelStripRef.current?.scrollBy({ left: -480, behavior: 'smooth' })
                }
              >
                <ChevronLeft size={16} />
              </button>
            )}

            <div
              ref={modelStripRef}
              className="model-cards-grid"
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && modelStripRef.current) {
                  modelStripRef.current.scrollLeft += e.deltaY;
                }
              }}
            >
              {availableModels.map((model) => {
                const isSelected = model.id === selectedModel.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    id={`model-card-${model.id}`}
                    title={`${model.name} (${model.upstreamModelId})${model.intelligenceRank ? ` • Intelligence Rank #${model.intelligenceRank}` : ''}`}
                    className={`model-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedModelId(model.id)}
                  >
                    <div className="model-card-logo">
                      <ModelBrandBadge brand={model.brand} />
                    </div>
                    <div className="model-card-info">
                      <p className="model-card-name">{model.name}</p>
                      <p className="model-card-cost">
                        {model.costPerMessage} tokens / message
                      </p>
                    </div>
                    {isSelected && (
                      <span className="model-selected-check" aria-hidden="true">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {availableModels.length > 4 && (
              <button
                type="button"
                className="model-scroll-arrow"
                aria-label="Scroll models right"
                onClick={() =>
                  modelStripRef.current?.scrollBy({ left: 480, behavior: 'smooth' })
                }
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </section>

        {/* Framed Inner Chat Stage */}
        <div className="chat-stage-wrapper">
          <div className="chat-stage-box">
            {!activeConversation || activeConversation.messages.length === 0 ? (
              <div className="chat-empty-state">
                <div className="empty-logo-glow">
                  <AuraPrismLogo size={56} />
                </div>
                <h2 className="empty-heading">How can I help you today?</h2>

                <div className="suggestion-pills">
                  {QUICK_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      id={`quick-prompt-${item.id}`}
                      className="suggestion-pill"
                      onClick={() => void sendPrompt(item.prompt)}
                    >
                      {renderQuickPromptIcon(item.icon)}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="messages-scroll">
                {activeConversation.messages.map((msg, idx) => {
                  const isLastAssistant =
                    msg.role === 'assistant' &&
                    idx === activeConversation.messages.length - 1;

                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="message-row user">
                        <div className="user-bubble">
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '8px',
                                marginBottom: '8px',
                              }}
                            >
                              {msg.attachments.map((att) =>
                                att.kind === 'image' ? (
                                  <img
                                    key={att.id}
                                    src={att.content}
                                    alt={att.name}
                                    style={{
                                      maxHeight: '140px',
                                      borderRadius: '8px',
                                      border: '1px solid var(--border-default)',
                                    }}
                                  />
                                ) : (
                                  <span key={att.id} className="attachment-chip">
                                    <FileText size={13} />
                                    <span>{att.name}</span>
                                  </span>
                                )
                              )}
                            </div>
                          )}
                          {msg.content}
                        </div>
                      </div>
                    );
                  }

                  const effectiveModelId =
                    msg.servedModelId || msg.modelId || selectedModel.upstreamModelId;
                  const effectiveBrand = inferBrandFromModelId(effectiveModelId);
                  const effectiveName =
                    msg.modelName || formatRealModelName(effectiveModelId);

                  return (
                    <div key={msg.id} className="message-row assistant">
                      <div className="assistant-avatar">
                        <ModelBrandBadge brand={effectiveBrand} />
                      </div>
                      <div className="assistant-body">
                        <div className="assistant-meta-bar">
                          <span className="assistant-model-name">
                            {effectiveName}
                          </span>
                          <span className="routed-via-badge">
                            {effectiveModelId}
                          </span>
                          {msg.tokenCost && (
                            <span className="token-spent-badge">
                              • {msg.tokenCost} tokens
                            </span>
                          )}
                        </div>

                        <MarkdownView
                          content={msg.content}
                          isStreaming={isStreaming && isLastAssistant}
                        />

                        {!isStreaming && msg.content && (
                          <div className="assistant-actions-row">
                            <button
                              type="button"
                              className="btn-ghost"
                              style={{ padding: '4px 8px', fontSize: '12px' }}
                              onClick={() => {
                                void navigator.clipboard.writeText(msg.content);
                                setCopiedMessageId(msg.id);
                                setTimeout(() => setCopiedMessageId(null), 1600);
                              }}
                            >
                              {copiedMessageId === msg.id ? (
                                <Check size={13} color="#34d399" />
                              ) : (
                                <Copy size={13} />
                              )}
                              <span>
                                {copiedMessageId === msg.id ? 'Copied' : 'Copy'}
                              </span>
                            </button>

                            {isLastAssistant && (
                              <button
                                type="button"
                                className="btn-ghost"
                                style={{ padding: '4px 8px', fontSize: '12px' }}
                                onClick={handleRegenerateLast}
                              >
                                <RotateCcw size={13} />
                                <span>Regenerate</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Bottom Composer Bar */}
            <div className="composer-zone">
              {attachments.length > 0 && (
                <div className="attachments-preview-row">
                  {attachments.map((att) => (
                    <div key={att.id} className="attachment-chip">
                      {att.kind === 'image' ? (
                        <img
                          src={att.content}
                          alt={att.name}
                          className="attachment-thumb"
                        />
                      ) : (
                        <FileText size={14} color="#a78bfa" />
                      )}
                      <span>
                        {att.name} ({att.sizeLabel})
                      </span>
                      <button
                        type="button"
                        className="icon-mini-btn"
                        onClick={() =>
                          setAttachments((prev) =>
                            prev.filter((x) => x.id !== att.id)
                          )
                        }
                        aria-label="Remove attachment"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="composer-box">
                <textarea
                  ref={textareaRef}
                  id="chat-composer-input"
                  className="composer-textarea"
                  rows={1}
                  placeholder="Type a message..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                />

                <div className="composer-tools">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".txt,.md,.json,.csv,.py,.js,.ts,.tsx,.html,.css,.sql,.xml,.yaml,.yml"
                    style={{ display: 'none' }}
                    onChange={(e) => void handleFileAttach(e)}
                  />
                  <input
                    ref={imageInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => void handleFileAttach(e)}
                  />

                  <button
                    type="button"
                    className="composer-icon-btn"
                    title="Attach code, CSV, or text file"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Paperclip size={18} />
                  </button>

                  <button
                    type="button"
                    className="composer-icon-btn"
                    title="Attach image for vision models"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImageIcon size={18} />
                  </button>

                  {isStreaming ? (
                    <button
                      type="button"
                      className="composer-send-btn"
                      onClick={handleStopGenerating}
                      title="Stop generating"
                    >
                      <Square size={15} fill="currentColor" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      id="chat-send-btn"
                      className="composer-send-btn"
                      disabled={!inputText.trim() && attachments.length === 0}
                      onClick={() => void sendPrompt()}
                      title="Send message"
                    >
                      <Send size={16} />
                    </button>
                  )}
                </div>
              </div>

              <div className="composer-status-footer">
                <span>
                  Using {selectedModel.name}{' '}
                  <code
                    style={{
                      fontSize: '11px',
                      opacity: 0.72,
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    ({selectedModel.upstreamModelId})
                  </code>
                </span>
                <span className="dot-sep">•</span>
                <span>{selectedModel.costPerMessage} tokens per message</span>
                <span className="dot-sep">•</span>
                <span>{user.tokens.toLocaleString()} tokens available</span>
                {user.tokens < selectedModel.costPerMessage && (
                  <>
                    <span className="dot-sep">•</span>
                    <button
                      type="button"
                      onClick={() => setShowEarnModal(true)}
                      style={{
                        color: '#fbbf24',
                        fontWeight: 600,
                        textDecoration: 'underline',
                        fontSize: '12px',
                      }}
                    >
                      Watch an ad to top up →
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEarnModal && (
        <EarnTokensModal
          user={user}
          onClose={() => setShowEarnModal(false)}
          onCreditTokens={handleCreditTokens}
        />
      )}

      {showAuthModal && (
        <AuthModal
          user={user}
          conversations={conversations}
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={(acc, imported) => {
            setUser(acc);
            setConversations(imported || loadConversations(acc.id));
            setActiveChatId(null);
          }}
          onToast={showToast}
        />
      )}

      {showGatewayModal && (
        <GatewayModal
          settings={gateway}
          status={gatewayStatus}
          models={availableModels}
          onClose={() => setShowGatewayModal(false)}
          onSave={(next, refreshed) => {
            setGateway(next);
            saveGatewaySettings(next);
            setGatewayStatus(refreshed);
            setShowGatewayModal(false);
            showToast('FreeLLMAPI Gateway configuration saved');
          }}
        />
      )}

      {toast && (
        <div className="toast-banner" role="status">
          <Sparkles size={16} color="#fbbf24" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
