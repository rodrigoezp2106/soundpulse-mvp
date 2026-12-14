import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { SpotifyUserProfile } from '../spotify/types';
import { spotifyClient } from '../spotify/httpClient';
import {
  clearLocalSession,
  startLogin,
  unlinkAccount as performUnlink,
} from './authService';
import { tokenStore } from './tokenStore';

interface AuthContextValue {
  user: SpotifyUserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => void;
  unlink: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SpotifyUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const queryClient = useQueryClient();

  const logout = useCallback(() => {
    clearLocalSession();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const unlink = useCallback(() => {
    queryClient.clear();
    setUser(null);
    performUnlink();
  }, [queryClient]);

  const refreshProfile = useCallback(async () => {
    const tokens = tokenStore.get();
    if (!tokens) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const profile = await spotifyClient.getCurrentUser();
      setUser(profile);
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'vd_spotify_tokens_v1' && !e.newValue) {
        queryClient.clear();
        setUser(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login: startLogin,
        logout,
        unlink,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
