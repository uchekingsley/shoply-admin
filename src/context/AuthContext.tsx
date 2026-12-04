import React, { createContext, useContext, useState } from 'react';
import { adminApi, isDemoMode, STORAGE_KEYS } from '../lib/api';
import { DEMO_ADMIN_USER } from '../lib/demoData';
import type { Customer } from '../types/admin';

interface AuthContextValue {
  user: Customer | null;
  token: string | null;
  demoMode: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUser(): Customer | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    return raw ? (JSON.parse(raw) as Customer) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoMode());
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_KEYS.token)
  );
  const [user, setUser] = useState<Customer | null>(() =>
    isDemoMode() ? DEMO_ADMIN_USER : loadStoredUser()
  );

  const login = async (identifier: string, password: string) => {
    localStorage.removeItem(STORAGE_KEYS.demo);
    setDemoMode(false);
    const res = await adminApi.login(identifier, password);
    localStorage.setItem(STORAGE_KEYS.token, res.accessToken);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(res.user));
    setToken(res.accessToken);
    setUser(res.user);
  };

  const enterDemoMode = () => {
    localStorage.setItem(STORAGE_KEYS.demo, 'true');
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(DEMO_ADMIN_USER));
    setDemoMode(true);
    setToken(null);
    setUser(DEMO_ADMIN_USER);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.demo);
    setToken(null);
    setUser(null);
    setDemoMode(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        demoMode,
        isAuthenticated: Boolean(demoMode || (token && user)),
        login,
        enterDemoMode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

