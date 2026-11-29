import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Profile, User } from '../types';

export function useAuth(onProfileLoaded: (profile: Profile | null) => void, setNotice: (msg: string) => void) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('job_agent_token'));
  const [user, setUser] = useState<User | null>(null);
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    api.me(token)
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          onProfileLoaded(data.profile);
        } else {
          localStorage.removeItem('job_agent_token');
          setToken(null);
          setUser(null);
        }
      })
      .catch(() => {});
  }, [token]);

  async function submitAuth(mode: 'login' | 'register', email: string, password: string, fullName: string) {
    setAuthError('');
    try {
      const res = mode === 'register'
        ? await api.register(email, password, fullName)
        : await api.login(email, password);
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }
      localStorage.setItem('job_agent_token', data.token);
      setToken(data.token);
      setUser(data.user);
      onProfileLoaded(data.profile);
      setAuthModal(null);
      setNotice(`Signed in as ${data.user.fullName || data.user.email}`);
    } catch {
      setAuthError('Could not connect to server');
    }
  }

  async function logout() {
    if (token) {
      await api.logout(token).catch(() => {});
    }
    localStorage.removeItem('job_agent_token');
    setToken(null);
    setUser(null);
    setNotice('Signed out');
  }

  function canManage(createdByUserId?: number | null): boolean {
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    return createdByUserId != null && createdByUserId === user.id;
  }

  return {
    token,
    user,
    authModal,
    setAuthModal,
    authError,
    setAuthError,
    submitAuth,
    logout,
    canManage,
  };
}
