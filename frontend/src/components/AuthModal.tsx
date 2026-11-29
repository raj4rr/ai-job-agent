import { FormEvent, useState } from 'react';

type Props = {
  mode: 'login' | 'register';
  error: string;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onClose: () => void;
  onSubmit: (mode: 'login' | 'register', email: string, password: string, fullName: string) => void;
};

export function AuthModal({ mode, error, onSwitchMode, onClose, onSubmit }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit(mode, email, password, fullName);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sectionhead">
          <h2 id="auth-modal-title">{mode === 'register' ? 'Create account' : 'Sign in'}</h2>
          <button type="button" className="secondary" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {error && <p className="error">{error}</p>}
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
              />
            </>
          )}
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
          <div className="row" style={{ marginTop: 12 }}>
            <button type="submit">{mode === 'register' ? 'Create account' : 'Sign in'}</button>
            <button
              type="button"
              className="secondary"
              onClick={() => onSwitchMode(mode === 'register' ? 'login' : 'register')}
            >
              {mode === 'register' ? 'Already have an account? Sign in' : 'Need an account? Register'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
