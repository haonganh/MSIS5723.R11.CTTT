import { createContext, useContext } from 'react';
import type { SessionUser, UserRole } from '@/types/contracts';

export interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<SessionUser | null>;
  updateUserName: (name: string) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'Customer':
      return '/customer';
    case 'Reception Staff':
      return '/staff';
    case 'Manager':
      return '/manager';
  }
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
