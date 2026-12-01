import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, onUnauthorized } from '@/api';
import type { LoginInput, RegisterInput, User } from '@/api/types';

import { session } from './session';

type AuthStatus = 'loading' | 'signed-out' | 'signed-in';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  /** Set when the session ended because the API answered 401. */
  sessionExpired: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    let mounted = true;
    session
      .load()
      .then(({ token, user: storedUser }) => {
        if (!mounted) return;
        setUser(storedUser);
        setStatus(token ? 'signed-in' : 'signed-out');
      })
      .catch(() => mounted && setStatus('signed-out'));
    return () => {
      mounted = false;
    };
  }, []);

  const signOut = useCallback(
    async (expired: boolean) => {
      await session.clear();
      queryClient.clear();
      setUser(null);
      setSessionExpired(expired);
      setStatus('signed-out');
    },
    [queryClient],
  );

  // Any 401 on an authenticated call (expired/invalid JWT) ends the session.
  useEffect(() => onUnauthorized(() => void signOut(true)), [signOut]);

  const login = useCallback(async (input: LoginInput) => {
    const res = await api.auth.login(input);
    await session.save(res.token, res.user);
    setUser(res.user);
    setSessionExpired(false);
    setStatus('signed-in');
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const res = await api.auth.register(input);
    await session.save(res.token, res.user);
    setUser(res.user);
    setSessionExpired(false);
    setStatus('signed-in');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, sessionExpired, login, register, logout: () => signOut(false) }),
    [status, user, sessionExpired, login, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
