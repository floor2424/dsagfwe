import { useRef, useState, type FormEvent } from 'react';
import { Cloud, Download, LogIn, LogOut, Upload, UserPlus, X } from 'lucide-react';
import {
  exportAccountPortableBundle,
  importAccountPortableBundle,
  isSupabaseCloudConfigured,
  registerAccount,
  signInAccount,
  switchToGuestAccount,
} from '../services/storageAndAuth';
import type { Conversation, UserAccount } from '../types';

interface AuthModalProps {
  user: UserAccount;
  conversations: Conversation[];
  onClose: () => void;
  onAuthenticated: (account: UserAccount, importedChats?: Conversation[]) => void;
  onToast: (msg: string) => void;
}

export function AuthModal({
  user,
  conversations,
  onClose,
  onAuthenticated,
  onToast,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>(
    user.isGuest ? 'signup' : 'signin'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup') {
      const res = await registerAccount({
        name,
        email,
        password,
        carryGuestDataFrom: user.isGuest ? user : undefined,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.account);
      onToast(`Welcome, ${res.account.name}! +250 Sign-Up Bonus Tokens added.`);
      onClose();
    } else {
      const res = await signInAccount({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.account);
      onToast(`Signed in as ${res.account.name}`);
      onClose();
    }
  };

  const handleExportBackup = () => {
    const json = exportAccountPortableBundle(user, conversations);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurachat-account-${user.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Account & chat backup downloaded');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const restored = importAccountPortableBundle(text);
      onAuthenticated(restored.account, restored.conversations);
      onToast(`Restored ${restored.account.name} (${restored.account.tokens} tokens)`);
      onClose();
    } catch {
      setError('Could not import backup file. Make sure it is a valid AuraChat JSON export.');
    }
  };

  const cloudActive = isSupabaseCloudConfigured();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-panel narrow"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
      >
        <div className="modal-header">
          <div>
            <h2 id="auth-modal-title" className="modal-title">
              {user.isGuest ? 'Save Your Account' : 'Account & Sync'}
            </h2>
            <p className="modal-subtitle">
              {user.isGuest
                ? 'Sign up free to claim +250 bonus tokens and keep your chat history.'
                : `Signed in as ${user.email}`}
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

        {!user.isGuest && (
          <div
            style={{
              padding: '14px',
              borderRadius: '12px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div>
              <div style={{ fontWeight: 700 }}>{user.name}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {user.tokens.toLocaleString()} Tokens available
              </div>
            </div>
            <button
              type="button"
              className="btn-outline"
              style={{ padding: '7px 12px', fontSize: '12.5px' }}
              onClick={() => {
                const guest = switchToGuestAccount();
                onAuthenticated(guest);
                onToast('Switched to Guest session');
                onClose();
              }}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
          >
            <UserPlus size={14} />
            <span>Sign Up (+250)</span>
          </button>
          <button
            type="button"
            className={`modal-tab ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="form-field">
              <label htmlFor="auth-name">Display Name</label>
              <input
                id="auth-name"
                type="text"
                className="form-input"
                placeholder="Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p style={{ color: '#fb7185', fontSize: '12.5px', margin: '0 0 12px' }}>
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" style={{ width: '100%' }}>
            {mode === 'signup' ? 'Create Account & Claim +250 Tokens' : 'Sign In'}
          </button>
        </form>

        {/* Portable Backup + Zero-Server Cloud Sync Status */}
        <div
          style={{
            marginTop: '18px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="btn-outline"
              style={{ flex: 1, padding: '8px 10px', fontSize: '12px' }}
              onClick={handleExportBackup}
            >
              <Download size={14} />
              <span>Export Backup</span>
            </button>
            <button
              type="button"
              className="btn-outline"
              style={{ flex: 1, padding: '8px 10px', fontSize: '12px' }}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} />
              <span>Restore Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportBackup(file);
                e.target.value = '';
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              fontSize: '11.5px',
              color: 'var(--text-muted)',
            }}
          >
            <Cloud size={13} color={cloudActive ? '#34d399' : '#a78bfa'} />
            <span>
              {cloudActive
                ? 'Supabase Free Cloud Sync active — accounts persist across devices.'
                : 'Zero-server browser vault active (optional free Supabase sync supported).'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
