import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch, setApiToken } from '../lib/api';
import type { PublicUser } from '../types/domain';

interface AuthContextValue {
  user: PublicUser | null;
  favouriteIds: string[];
  loading: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: 'CUSTOMER' | 'OWNER' | 'AGENT';
    agencyName?: string;
    reraId?: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
  toggleFavourite: (propertyId: string) => Promise<boolean>;
  refreshFavourites: () => Promise<void>;
  returnPath: string | null;
  setReturnPath: (path: string | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [returnPath, setReturnPath] = useState<string | null>(null);

  const refreshFavourites = useCallback(async () => {
    try {
      const res = await apiFetch<{ favouriteIds: string[] }>('/api/v1/account/favourites');
      setFavouriteIds(res.favouriteIds);
    } catch {
      setFavouriteIds([]);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void refreshFavourites();
    } else {
      setFavouriteIds([]);
    }
  }, [user, refreshFavourites]);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setApiToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      role: 'CUSTOMER' | 'OWNER' | 'AGENT';
      agencyName?: string;
      reraId?: string;
    }) => {
      setLoading(true);
      try {
        const res = await apiFetch<{ token: string; user: PublicUser }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify(input),
        });
        setApiToken(res.token);
        setUser(res.user);
        return res.user;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setApiToken(null);
    setUser(null);
    setFavouriteIds([]);
  }, []);

  const toggleFavourite = useCallback(
    async (propertyId: string) => {
      if (!user) {
        return false;
      }
      const res = await apiFetch<{ saved: boolean; favouriteIds: string[] }>(
        `/api/v1/account/favourites/${propertyId}`,
        { method: 'POST' },
      );
      setFavouriteIds(res.favouriteIds);
      return res.saved;
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        favouriteIds,
        loading,
        login,
        register,
        logout,
        toggleFavourite,
        refreshFavourites,
        returnPath,
        setReturnPath,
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
