import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { api, setAuthToken, setUnauthorizedHandler } from '../api/client';

const TOKEN_KEY = 'avca_jwt';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [booting, setBooting] = useState(true);

  const clearSession = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setStats(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  }, []);

  const startSession = useCallback(async (token, nextUser) => {
    setAuthToken(token);
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } catch {
      // storage unavailable (e.g. web preview) - session lasts until app closes
    }
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await api.me();
    setUser(data.user);
    setStats(data.stats);
    return data;
  }, []);

  // Restore session from secure storage on app start
  useEffect(() => {
    setUnauthorizedHandler(() => clearSession());
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          setAuthToken(token);
          await refreshUser();
        }
      } catch (err) {
        if (err.status === 401) await clearSession();
        else setAuthToken(null); // server offline: show login, keep token for next launch
      } finally {
        setBooting(false);
      }
    })();
  }, [clearSession, refreshUser]);

  const login = useCallback(
    async (identifier, password) => {
      const data = await api.login({ identifier, password });
      await startSession(data.token, data.user);
      refreshUser().catch(() => {});
      return data;
    },
    [startSession, refreshUser]
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.register(payload);
      await startSession(data.token, data.user);
      refreshUser().catch(() => {});
      return data;
    },
    [startSession, refreshUser]
  );

  const value = useMemo(
    () => ({ user, stats, booting, login, register, logout: clearSession, refreshUser, setUser }),
    [user, stats, booting, login, register, clearSession, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
