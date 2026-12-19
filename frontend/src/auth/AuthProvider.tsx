import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getMeApi, loginApi, logoutApi } from '@/api/auth.api';
import { setUnauthorizedHandler } from '@/api/http';
import { clearBookingDraft } from '@/lib/bookingDraft';
import { AuthContext, type AuthContextValue } from './useAuth';
import type { SessionUser } from '@/types/contracts';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async (): Promise<SessionUser | null> => {
    try {
      const me = await getMeApi();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      clearBookingDraft();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<SessionUser> => {
    const loggedIn = await loginApi({ username, password });
    setUser(loggedIn);
    if (loggedIn.role !== 'Customer') {
      clearBookingDraft();
    }
    return loggedIn;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutApi();
    } catch {
      // Clear local session state even if server session already expired
    } finally {
      setUser(null);
      clearBookingDraft();
    }
  }, []);

  const updateUserName = useCallback((name: string) => {
    setUser((prev) => (prev ? { ...prev, name } : prev));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      logout,
      refreshSession,
      updateUserName,
    }),
    [user, loading, login, logout, refreshSession, updateUserName]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
