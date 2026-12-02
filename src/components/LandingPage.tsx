import { useRef } from 'react';
import {
  ArrowRight,
  Gift,
  Infinity as InfinityIcon,
  Layers,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import type { ModelOption, UserAccount } from '../types';
import {
  AuraPrismLogo,
  GoldCoinsIcon,
  HeroCoinsIllustration,
  HeroSparklesIllustration,
  HeroWatchAdIllustration,
  ModelBrandBadge,
} from './BrandIcons';

interface LandingPageProps {
  user: UserAccount;
  models: ModelOption[];
  onStartChatting: (modelId?: string) => void;
  onOpenNeo: () => void;
  onOpenEarnTokens: () => void;
  onOpenAuth: () => void;
  onOpenGateway: () => void;
}

export function LandingPage({
  user,
  models,
  onStartChatting,
  onOpenNeo,
  onOpenEarnTokens,
  onOpenAuth,
  onOpenGateway,
}: LandingPageProps) {
  const howItWorksRef = useRef<HTMLElement | null>(null);

  const scrollToDetails = () => {
    howItWorksRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page">
      {/* Organic Cosmic Silk Wave Backdrop matching image_2.png */}
      <div className="landing-wave-bg" aria-hidden="true">
        <svg
          viewBox="0 0 1440 720"
          fill="none"
          preserveAspectRatio="none"
          style={{ width: '100%', height: '100%', opacity: 0.9 }}
        >
          <defs>
            <linearGradient id="waveFill1" x1="580" y1="60" x2="1380" y2="620" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#4C1D95" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#090814" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="waveStroke1" x1="560" y1="90" x2="1400" y2="540" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0" />
              <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <path
            d="M480 620C690 560 830 220 1120 120C1275 66 1385 95 1460 155V690H480V620Z"
            fill="url(#waveFill1)"
          />
          <path
            d="M450 610C690 545 845 205 1135 115C1285 68 1390 102 1460 162"
            stroke="url(#waveStroke1)"
            strokeWidth="2"
          />
          <path
            d="M580 660C820 620 980 430 1260 470C1360 484 1415 520 1460 555"
            stroke="url(#waveStroke1)"
            strokeWidth="1.4"
            opacity="0.6"
          />
        </svg>
      </div>

      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="brand-lockup">
          <AuraPrismLogo size={34} />
          <span>AuraChat</span>
        </div>

        <nav className="landing-nav-links" aria-label="Primary navigation">
          <button type="button" onClick={onOpenNeo} style={{ color: '#67e8f9', fontWeight: 700 }}>
            Neo Agent
          </button>
          <button type="button" onClick={scrollToDetails}>
            How It Works
          </button>
          <button type="button" onClick={onOpenEarnTokens}>
            Earn Tokens
          </button>
          <button type="button" onClick={onOpenGateway}>
            FreeLLMAPI Router
          </button>
        </nav>

        <div className="landing-nav-actions">
          <button
            type="button"
            className="token-pill"
            onClick={onOpenEarnTokens}
            title="Click to earn more free tokens"
          >
            <GoldCoinsIcon size={17} />
            <span>{user.tokens.toLocaleString()} Tokens</span>
          </button>

          <button
            type="button"
            className="btn-outline"
            onClick={onOpenAuth}
            id="landing-auth-btn"
          >
            <User size={15} />
            <span>{user.isGuest ? 'Sign Up' : user.name}</span>
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={() => onStartChatting()}
            id="nav-open-chat-btn"
          >
            <span>Open Chat</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </header>

      {/* Main Hero Section (Matches image_2.png) */}
      <main className="hero-section">
        <div>
          <div className="hero-eyebrow">
            <Sparkles size={14} color="#fbbf24" />
            <span>Ad-Funded AI Chat</span>
          </div>

          <h1 className="hero-title">
            Use powerful AI models
            <br />
            <span className="accent-free">for free</span> with ads
          </h1>

          <p className="hero-subtitle">
            Chat with real AI models like{' '}
            {models
              .slice(0, 4)
              .map((m) => m.name)
              .join(', ')}
            . Watch ads or complete surveys to earn tokens, then use them to chat.
          </p>

          <div className="hero-cta-row">
            <button
              type="button"
              className="btn-primary hero-cta-primary"
              onClick={() => onStartChatting()}
              id="hero-start-chatting-btn"
            >
              <span>Start Chatting</span>
              <ArrowRight size={18} />
            </button>

            <button
              type="button"
              className="btn-outline hero-cta-secondary"
              onClick={scrollToDetails}
              id="hero-how-it-works-btn"
            >
              <PlayCircle size={18} color="#c4b5fd" />
              <span>How It Works</span>
            </button>
          </div>
        </div>

        {/* 3-Step Visual Cards: Watch Ads -> Earn Tokens -> Chat with Powerful AI Models */}
        <div className="hero-steps-flow" aria-label="How token rewards work">
          <button
            type="button"
            className="hero-step-card"
            onClick={onOpenEarnTokens}
          >
            <div className="hero-step-icon-wrap">
              <HeroWatchAdIllustration />
            </div>
            <p className="hero-step-title">Watch Ads</p>
            <p className="hero-step-sub">or Take Surveys</p>
          </button>

          <ArrowRight size={22} className="hero-step-arrow" />

          <button
            type="button"
            className="hero-step-card"
            onClick={onOpenEarnTokens}
          >
            <div className="hero-step-icon-wrap">
              <HeroCoinsIllustration />
            </div>
            <p className="hero-step-title">Earn</p>
            <p className="hero-step-sub">Tokens</p>
          </button>

          <ArrowRight size={22} className="hero-step-arrow" />

          <button
            type="button"
            className="hero-step-card step-cyan-glow"
            onClick={() => onStartChatting()}
          >
            <div className="hero-step-icon-wrap">
              <HeroSparklesIllustration />
            </div>
            <p className="hero-step-title">Chat with</p>
            <p className="hero-step-sub">Powerful AI Models</p>
          </button>
        </div>
      </main>

      {/* Bottom 4-Pillar Feature Strip (Matches image_2.png) */}
      <section className="hero-pillars-bar" aria-label="Core benefits">
        <div className="hero-pillars-inner">
          <div className="pillar-item">
            <div className="pillar-icon-box">
              <InfinityIcon size={20} />
            </div>
            <div>
              <p className="pillar-title">Use Leading Models</p>
              <p className="pillar-desc">Access top AI models in one place</p>
            </div>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon-box">
              <Zap size={20} />
            </div>
            <div>
              <p className="pillar-title">Earn Tokens for Free</p>
              <p className="pillar-desc">Watch ads or complete surveys</p>
            </div>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon-box">
              <Layers size={20} />
            </div>
            <div>
              <p className="pillar-title">Multiple Model Choices</p>
              <p className="pillar-desc">Pick the best model for your task</p>
            </div>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon-box">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="pillar-title">Fair &amp; Sustainable</p>
              <p className="pillar-desc">Ads keep AI access free for everyone</p>
            </div>
          </div>
        </div>
      </section>

      {/* Below-the-Fold Model Lineup & FreeLLMAPI Routing Overview */}
      <section className="landing-details" ref={howItWorksRef}>
        <div className="section-header-center">
          <h2>Transparent Token Costs. Powered by FreeLLMAPI.</h2>
          <p>
            Every model shows its exact token cost per message upfront. Behind the
            scenes, FreeLLMAPI stacks free-tier quotas and fails over seamlessly
            so you never need a paid server or subscription.
          </p>
        </div>

        <div className="landing-models-showcase">
          {models.map((m) => (
            <div key={m.id} className="showcase-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="model-card-logo">
                  <ModelBrandBadge brand={m.brand} />
                </div>
                <span className="routed-via-badge">
                  {m.costPerMessage} tokens / msg
                </span>
              </div>
              <div>
                <h3 style={{ margin: '4px 0 2px', fontSize: '16px' }}>{m.name}</h3>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: 'var(--violet-400)',
                    marginBottom: '6px',
                    wordBreak: 'break-all',
                  }}
                >
                  {m.upstreamModelId}
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {m.tagline}
                </p>
              </div>
              <button
                type="button"
                className="btn-outline"
                style={{ marginTop: 'auto', width: '100%', padding: '8px 12px', fontSize: '13px' }}
                onClick={() => onStartChatting(m.id)}
              >
                <span>Chat with {m.name}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: '34px',
            padding: '22px 26px',
            borderRadius: '16px',
            background: 'rgba(21, 18, 39, 0.72)',
            border: '1px solid var(--border-default)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '16px' }}>
              Ready to top up your balance?
            </h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
              You start with 1,250 free tokens. Watch a 6-second sponsor spot, take a
              quick 3-question survey, or redeem promo code{' '}
              <code style={{ color: '#e9d5ff', fontFamily: 'var(--font-mono)' }}>
                FREELLM100
              </code>{' '}
              anytime.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn-outline" onClick={onOpenEarnTokens}>
              <Gift size={16} />
              <span>Earn Free Tokens</span>
            </button>
            <button type="button" className="btn-primary" onClick={() => onStartChatting()}>
              <span>Launch Workspace</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
