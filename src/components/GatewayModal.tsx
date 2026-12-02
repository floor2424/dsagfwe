import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  RefreshCw,
  Server,
  Sliders,
  X,
} from 'lucide-react';
import { fetchGatewayStatus } from '../services/chatClient';
import type {
  GatewayLiveStatus,
  GatewaySettings,
  ModelOption,
} from '../types';

interface GatewayModalProps {
  settings: GatewaySettings;
  status: GatewayLiveStatus | null;
  models: ModelOption[];
  onClose: () => void;
  onSave: (next: GatewaySettings, refreshedStatus: GatewayLiveStatus) => void;
}

export function GatewayModal({
  settings,
  status,
  models,
  onClose,
  onSave,
}: GatewayModalProps) {
  const [tab, setTab] = useState<'freellmapi' | 'serverless' | 'mapping'>('freellmapi');
  const [draft, setDraft] = useState<GatewaySettings>(() =>
    JSON.parse(JSON.stringify(settings)) as GatewaySettings
  );
  const [testing, setTesting] = useState(false);
  const [liveStatus, setLiveStatus] = useState<GatewayLiveStatus | null>(status);

  const handleTestAndSave = async () => {
    setTesting(true);
    const refreshed = await fetchGatewayStatus(draft);
    setLiveStatus(refreshed);
    setTesting(false);
    onSave(draft, refreshed);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gateway-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="gateway-modal-title" className="modal-title">
              FreeLLMAPI Router &amp; Zero-Server Setup
            </h2>
            <p className="modal-subtitle">
              Connect a{' '}
              <a
                href="https://github.com/tashfeenahmed/freellmapi"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#c4b5fd', textDecoration: 'underline' }}
              >
                tashfeenahmed/freellmapi
              </a>{' '}
              router URL or drop free provider keys directly into the built-in serverless failover pool.
            </p>
          </div>
          <button
            type="button"
            className="icon-mini-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${tab === 'freellmapi' ? 'active' : ''}`}
            onClick={() => setTab('freellmapi')}
          >
            <Server size={14} />
            <span>FreeLLMAPI Endpoint</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'serverless' ? 'active' : ''}`}
            onClick={() => setTab('serverless')}
          >
            <KeyRound size={14} />
            <span>Serverless Free Keys</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${tab === 'mapping' ? 'active' : ''}`}
            onClick={() => setTab('mapping')}
          >
            <Sliders size={14} />
            <span>Model Mapping</span>
          </button>
        </div>

        {tab === 'freellmapi' && (
          <div>
            <div className="form-field">
              <label htmlFor="freellmapi-url">
                FreeLLMAPI Base URL (e.g. <code>http://localhost:3001/v1</code> or your free Hugging Face Docker Space URL)
              </label>
              <input
                id="freellmapi-url"
                type="url"
                className="form-input"
                placeholder="http://localhost:3001/v1"
                value={draft.freellmapiUrl}
                onChange={(e) =>
                  setDraft({ ...draft, freellmapiUrl: e.target.value })
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="freellmapi-key">
                Unified API Key (<code>freellmapi-...</code> from your FreeLLMAPI Keys page)
              </label>
              <input
                id="freellmapi-key"
                type="password"
                className="form-input"
                placeholder="freellmapi-your-unified-key"
                value={draft.freellmapiKey}
                onChange={(e) =>
                  setDraft({ ...draft, freellmapiKey: e.target.value })
                }
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
                marginBottom: '14px',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={draft.directBrowserMode}
                onChange={(e) =>
                  setDraft({ ...draft, directBrowserMode: e.target.checked })
                }
              />
              <span>
                Call FreeLLMAPI directly from the browser (enable this if your FreeLLMAPI runs on{' '}
                <code>localhost:3001</code> on your own PC while viewing a deployed site)
              </span>
            </label>

            <div
              style={{
                padding: '13px 15px',
                borderRadius: '12px',
                background: 'rgba(139, 92, 246, 0.1)',
                border: '1px solid var(--border-default)',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
                lineHeight: 1.55,
              }}
            >
              <strong style={{ color: '#fff' }}>
                💡 How to host without paying for a server:
              </strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
                <li>
                  <strong>Option 1 (Zero Containers)</strong>: Deploy this repo to{' '}
                  <strong>Vercel Free Tier</strong> and set free API keys (Groq, Google AI Studio, OpenRouter, Cerebras) in Vercel Environment Variables — visitors never see your keys!
                </li>
                <li>
                  <strong>Option 2 (Full 87-Provider FreeLLMAPI for $0)</strong>: Deploy{' '}
                  <code>deploy/huggingface-freellmapi/Dockerfile</code> to a free{' '}
                  <strong>Hugging Face Docker Space</strong> (16 GB RAM free) and set{' '}
                  <code>FREELLMAPI_BASE_URL</code> + <code>FREELLMAPI_API_KEY</code> on Vercel.
                </li>
              </ul>
            </div>

            {liveStatus && liveStatus.freellmapiModels.length > 0 && (
              <div style={{ marginTop: '14px' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  Ready Models Discovered on FreeLLMAPI ({liveStatus.freellmapiModels.length}):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {liveStatus.freellmapiModels.slice(0, 18).map((m) => (
                    <span key={m.id} className="routed-via-badge">
                      {m.id}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'serverless' && (
          <div>
            <p
              style={{
                margin: '0 0 14px',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
              }}
            >
              No FreeLLMAPI server running yet? Paste one or more free-tier API keys below (or set{' '}
              <code>GROQ_API_KEY</code>, <code>GEMINI_API_KEY</code>,{' '}
              <code>OPENROUTER_API_KEY</code>, <code>CEREBRAS_API_KEY</code> in Vercel env vars so they stay 100% server-side). The built-in router fails over across them automatically!
            </p>

            <div className="reward-grid">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="key-groq">
                  Groq Free Key (console.groq.com)
                </label>
                <input
                  id="key-groq"
                  type="password"
                  className="form-input"
                  placeholder="gsk_..."
                  value={draft.providerKeys.groq || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      providerKeys: { ...draft.providerKeys, groq: e.target.value },
                    })
                  }
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="key-gemini">
                  Google Gemini Free Key (aistudio.google.com)
                </label>
                <input
                  id="key-gemini"
                  type="password"
                  className="form-input"
                  placeholder="AIza..."
                  value={draft.providerKeys.gemini || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      providerKeys: { ...draft.providerKeys, gemini: e.target.value },
                    })
                  }
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="key-openrouter">
                  OpenRouter Free Key (openrouter.ai)
                </label>
                <input
                  id="key-openrouter"
                  type="password"
                  className="form-input"
                  placeholder="sk-or-v1-..."
                  value={draft.providerKeys.openrouter || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      providerKeys: {
                        ...draft.providerKeys,
                        openrouter: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="key-cerebras">
                  Cerebras Free Key (cloud.cerebras.ai)
                </label>
                <input
                  id="key-cerebras"
                  type="password"
                  className="form-input"
                  placeholder="csk-..."
                  value={draft.providerKeys.cerebras || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      providerKeys: {
                        ...draft.providerKeys,
                        cerebras: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'mapping' && (
          <div>
            <p
              style={{
                margin: '0 0 14px',
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
              }}
            >
              Each card shows and calls its real upstream model ID directly. You can optionally override any card with another FreeLLMAPI model ID (e.g.{' '}
              <code>llama-3.3-70b-versatile</code>, <code>gemini-2.5-flash</code>,{' '}
              <code>qwen/qwen3-32b</code>, or <code>fusion</code>):
            </p>
            {models.map((m) => (
              <div key={m.id} className="form-field">
                <label htmlFor={`map-${m.id}`}>
                  {m.name} ({m.costPerMessage} tokens/msg) — Upstream ID:{' '}
                  <code>{m.upstreamModelId}</code>
                </label>
                <input
                  id={`map-${m.id}`}
                  type="text"
                  className="form-input"
                  placeholder={m.upstreamModelId}
                  value={draft.modelOverrides[m.id] || ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      modelOverrides: {
                        ...draft.modelOverrides,
                        [m.id]: e.target.value,
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}

        <div
          style={{
            marginTop: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <a
            href="https://github.com/tashfeenahmed/freellmapi"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost"
          >
            <span>FreeLLMAPI Docs</span>
            <ExternalLink size={13} />
          </a>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => void handleTestAndSave()}
              disabled={testing}
            >
              {testing ? <RefreshCw size={15} /> : <CheckCircle2 size={15} />}
              <span>{testing ? 'Checking Router...' : 'Save & Apply'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
