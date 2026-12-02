import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Gift,
  Play,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import {
  AD_CAMPAIGNS,
  getExternalOfferwallAdapters,
  PROMO_CODES,
  SURVEY_OFFERS,
  type AdCampaign,
  type SurveyOffer,
} from '../services/adRewards';
import type { UserAccount } from '../types';
import { GoldCoinsIcon } from './BrandIcons';

interface EarnTokensModalProps {
  user: UserAccount;
  onClose: () => void;
  onCreditTokens: (
    amount: number,
    label: string,
    source: 'ad' | 'survey' | 'daily' | 'promo',
    extraUpdate?: Partial<UserAccount>
  ) => void;
}

export function EarnTokensModal({
  user,
  onClose,
  onCreditTokens,
}: EarnTokensModalProps) {
  const [tab, setTab] = useState<'ads' | 'surveys' | 'daily'>('ads');

  // Active rewarded video player state
  const [activeAd, setActiveAd] = useState<AdCampaign | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const adCompleted = Boolean(activeAd && secondsLeft <= 0);

  // Active interactive survey state
  const [activeSurvey, setActiveSurvey] = useState<SurveyOffer | null>(null);
  const [surveyStep, setSurveyStep] = useState(0);
  const [completedSurveyIds, setCompletedSurveyIds] = useState<string[]>([]);

  // Promo code & daily date key state
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!activeAd || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAd, secondsLeft]);

  const startWatchingAd = (campaign: AdCampaign) => {
    setActiveAd(campaign);
    setSecondsLeft(campaign.durationSeconds);
  };

  const claimAdReward = () => {
    if (!activeAd || !adCompleted) return;
    onCreditTokens(
      activeAd.rewardTokens,
      `Watched Ad: ${activeAd.sponsor}`,
      'ad'
    );
    setActiveAd(null);
  };

  const startSurvey = (offer: SurveyOffer) => {
    setActiveSurvey(offer);
    setSurveyStep(0);
  };

  const answerSurveyQuestion = () => {
    if (!activeSurvey) return;
    if (surveyStep + 1 < activeSurvey.questions.length) {
      setSurveyStep(surveyStep + 1);
    } else {
      onCreditTokens(
        activeSurvey.rewardTokens,
        `Completed Survey: ${activeSurvey.title}`,
        'survey'
      );
      setCompletedSurveyIds((prev) => [...prev, activeSurvey.id]);
      setActiveSurvey(null);
    }
  };

  const claimedToday = user.lastDailyClaimDate === todayKey;

  const handleDailyCheckIn = () => {
    if (claimedToday) return;
    const nextStreak = user.lastDailyClaimDate ? Math.min(7, user.streakDays + 1) : 1;
    const reward = 75 + (nextStreak - 1) * 25;
    onCreditTokens(reward, `Day ${nextStreak} Check-in Streak`, 'daily', {
      streakDays: nextStreak,
      lastDailyClaimDate: todayKey,
    });
  };

  const handleRedeemPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (user.redeemedCodes.includes(code)) {
      setPromoMsg('You already redeemed this code on your account.');
      return;
    }
    const amount = PROMO_CODES[code];
    if (!amount) {
      setPromoMsg('Invalid code. Try FREELLM100 or WELCOME50!');
      return;
    }
    onCreditTokens(amount, `Promo Code: ${code}`, 'promo', {
      redeemedCodes: [...user.redeemedCodes, code],
    });
    setPromoInput('');
    setPromoMsg(`+${amount} Tokens credited!`);
  };

  const externalAdapters = getExternalOfferwallAdapters();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="earn-tokens-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="earn-tokens-title" className="modal-title">
              Earn Free Tokens
            </h2>
            <p className="modal-subtitle">
              Watch short sponsor ads or answer quick surveys to fund your AI chats.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="token-pill">
              <GoldCoinsIcon size={16} />
              <span>{user.tokens.toLocaleString()}</span>
            </div>
            <button
              type="button"
              className="icon-mini-btn"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${tab === 'ads' ? 'active' : ''}`}
            onClick={() => {
              setTab('ads');
              setActiveSurvey(null);
            }}
          >
            <Tv size={15} />
            <span>Watch Ads</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'surveys' ? 'active' : ''}`}
            onClick={() => {
              setTab('surveys');
              setActiveAd(null);
            }}
          >
            <ClipboardList size={15} />
            <span>Take Surveys</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'daily' ? 'active' : ''}`}
            onClick={() => {
              setTab('daily');
              setActiveAd(null);
              setActiveSurvey(null);
            }}
          >
            <Gift size={15} />
            <span>Bonuses &amp; Ledger</span>
          </button>
        </div>

        {/* TAB 1: WATCH ADS */}
        {tab === 'ads' && (
          <div>
            {activeAd ? (
              <div className="ad-player-stage">
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: '#c4b5fd',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {activeAd.sponsor}
                </span>
                <h3 style={{ margin: '10px 0 8px', fontSize: '19px' }}>
                  {activeAd.headline}
                </h3>
                <p
                  style={{
                    margin: '0 auto 14px',
                    maxWidth: '440px',
                    fontSize: '13.5px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {activeAd.description}
                </p>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${
                        ((activeAd.durationSeconds - secondsLeft) /
                          activeAd.durationSeconds) *
                        100
                      }%`,
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    marginTop: '16px',
                  }}
                >
                  <a
                    href={activeAd.ctaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline"
                    style={{ padding: '8px 14px', fontSize: '13px' }}
                  >
                    <span>{activeAd.ctaLabel}</span>
                    <ExternalLink size={13} />
                  </a>

                  {adCompleted ? (
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={claimAdReward}
                      id="claim-ad-reward-btn"
                    >
                      <CheckCircle2 size={16} />
                      <span>Claim +{activeAd.rewardTokens} Tokens</span>
                    </button>
                  ) : (
                    <button type="button" className="btn-primary" disabled>
                      <span>Reward unlocks in {secondsLeft}s...</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="reward-grid">
                {AD_CAMPAIGNS.map((ad) => (
                  <div key={ad.id} className="reward-card">
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '10px',
                        }}
                      >
                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {ad.durationSeconds}s Video Spot
                        </span>
                        <span className="reward-amount-badge">
                          +{ad.rewardTokens} Tokens
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>
                        {ad.headline}
                      </h3>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {ad.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ width: '100%', padding: '9px 14px' }}
                      onClick={() => startWatchingAd(ad)}
                    >
                      <Play size={15} />
                      <span>Watch &amp; Earn +{ad.rewardTokens}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TAKE SURVEYS */}
        {tab === 'surveys' && (
          <div>
            {activeSurvey ? (
              <div className="ad-player-stage" style={{ textAlign: 'left' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <span style={{ fontSize: '12px', color: '#c4b5fd', fontWeight: 600 }}>
                    {activeSurvey.title} — Question {surveyStep + 1} of{' '}
                    {activeSurvey.questions.length}
                  </span>
                  <span className="reward-amount-badge">
                    +{activeSurvey.rewardTokens} Tokens
                  </span>
                </div>

                <h3 style={{ margin: '8px 0 14px', fontSize: '16.5px' }}>
                  {activeSurvey.questions[surveyStep].question}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeSurvey.questions[surveyStep].options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className="btn-outline"
                      style={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        padding: '11px 14px',
                      }}
                      onClick={answerSurveyQuestion}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="reward-grid">
                  {SURVEY_OFFERS.map((offer) => {
                    const done = completedSurveyIds.includes(offer.id);
                    return (
                      <div key={offer.id} className="reward-card">
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginBottom: '8px',
                            }}
                          >
                            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                              {offer.estimatedTime}
                            </span>
                            <span className="reward-amount-badge">
                              +{offer.rewardTokens} Tokens
                            </span>
                          </div>
                          <h3 style={{ margin: '0 0 4px', fontSize: '15px' }}>
                            {offer.title}
                          </h3>
                          <p
                            style={{
                              margin: 0,
                              fontSize: '12.5px',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {offer.providerLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ width: '100%', padding: '9px 14px' }}
                          disabled={done}
                          onClick={() => startSurvey(offer)}
                        >
                          {done ? (
                            <>
                              <CheckCircle2 size={15} />
                              <span>Completed</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={15} />
                              <span>Start Survey</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* External Offerwall Network Hooks */}
                <div
                  style={{
                    marginTop: '14px',
                    padding: '12px 14px',
                    borderRadius: '11px',
                    background: 'rgba(8, 7, 17, 0.6)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '12px',
                    color: 'var(--text-muted)',
                  }}
                >
                  <strong style={{ color: 'var(--text-secondary)' }}>
                    Partner Offerwall Adapters:
                  </strong>{' '}
                  {externalAdapters
                    .map(
                      (a) =>
                        `${a.name} (${a.configured ? 'Live' : 'Set env var to enable'})`
                    )
                    .join(' • ')}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: DAILY CHECK-IN, PROMO CODE & LEDGER */}
        {tab === 'daily' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              className="reward-card"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CalendarCheck size={18} color="#a78bfa" />
                  <h3 style={{ margin: 0, fontSize: '15px' }}>
                    Daily Streak Check-In (Day {user.streakDays})
                  </h3>
                </div>
                <p
                  style={{
                    margin: '4px 0 0',
                    fontSize: '12.5px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Come back daily to earn up to +225 bonus tokens per check-in.
                </p>
              </div>
              <button
                type="button"
                className="btn-primary"
                disabled={claimedToday}
                onClick={handleDailyCheckIn}
              >
                {claimedToday ? 'Claimed Today ✓' : 'Claim Daily +75 Tokens'}
              </button>
            </div>

            <div className="reward-card">
              <label
                htmlFor="promo-code-input"
                style={{ fontSize: '13px', fontWeight: 600 }}
              >
                Redeem Promo Code (Try <code style={{ color: '#e9d5ff' }}>FREELLM100</code>)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="promo-code-input"
                  type="text"
                  className="form-input"
                  placeholder="Enter code..."
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-outline"
                  onClick={handleRedeemPromo}
                >
                  Redeem
                </button>
              </div>
              {promoMsg && (
                <span style={{ fontSize: '12px', color: '#c4b5fd' }}>{promoMsg}</span>
              )}
            </div>

            <div>
              <h4
                style={{
                  margin: '4px 0 8px',
                  fontSize: '12.5px',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Recent Token Activity
              </h4>
              <div
                style={{
                  maxHeight: '150px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                {user.ledger.slice(0, 12).map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(255,255,255,0.03)',
                      fontSize: '12.5px',
                    }}
                  >
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {entry.label}
                    </span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: entry.delta >= 0 ? '#34d399' : '#b8b3d1',
                      }}
                    >
                      {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
