import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  cancelPendingRequests,
  setAccessToken,
  setUnauthorizedHandler,
} from '@/services/apiClient';
import { authService } from '@/services/authService';
import type { LoginPayload, RegisterPayload, UserProfile } from '@/types/auth';
import { AuthContext, type AuthContextValue } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => typeof authService.refresh === 'function');
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  const expirationTimerRef = useRef<number | null>(null);

  const clearExpirationTimer = useCallback(() => {
    if (expirationTimerRef.current !== null) {
      window.clearTimeout(expirationTimerRef.current);
      expirationTimerRef.current = null;
    }
  }, []);

  const clearAuthState = useCallback(
    (expired = false) => {
      clearExpirationTimer();
      cancelPendingRequests();
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
      setSessionExpired(expired);
    },
    [clearExpirationTimer, queryClient]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthState(true);
    });
    return () => {
      setUnauthorizedHandler(null);
      clearExpirationTimer();
    };
  }, [clearAuthState, clearExpirationTimer]);

  useEffect(() => {
    if (typeof authService.refresh !== 'function') {
      return;
    }
    let active = true;
    (async () => {
      try {
        const refreshed = await authService.refresh();
        if (!active) return;
        setAccessToken(refreshed.accessToken);
        const profile = await authService.getCurrentUser();
        if (!active) return;
        setUser(profile);
        clearExpirationTimer();
        if (refreshed.expiresIn > 0) {
          expirationTimerRef.current = window.setTimeout(() => {
            clearAuthState(true);
          }, refreshed.expiresIn * 1000);
        }
      } catch {
        if (active) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [clearAuthState, clearExpirationTimer]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<UserProfile> => {
      setIsLoading(true);
      setSessionExpired(false);
      queryClient.clear();

      try {
        const loginResponse = await authService.login(payload);
        setAccessToken(loginResponse.accessToken);

        // Fetch authoritative identity from /api/auth/me
        const profile = await authService.getCurrentUser();
        setUser(profile);

        clearExpirationTimer();
        if (loginResponse.expiresIn > 0) {
          expirationTimerRef.current = window.setTimeout(() => {
            clearAuthState(true);
          }, loginResponse.expiresIn * 1000);
        }

        return profile;
      } catch (error) {
        setAccessToken(null);
        setUser(null);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [clearAuthState, clearExpirationTimer, queryClient]
  );

  const register = useCallback(async (payload: RegisterPayload): Promise<UserProfile> => {
    setIsLoading(true);
    try {
      return await authService.register(payload);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.logout();
    } catch {
      // Clear client state even if token already expired on server
    } finally {
      clearAuthState(false);
    }
  }, [clearAuthState]);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      isLoading,
      sessionExpired,
      login,
      register,
      logout,
      clearSessionExpired,
    }),
    [user, isLoading, sessionExpired, login, register, logout, clearSessionExpired]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
