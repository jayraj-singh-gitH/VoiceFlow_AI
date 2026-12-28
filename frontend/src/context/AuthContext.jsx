import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  extractApiError,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refreshUser = useCallback(async () => {
    try {
      const result = await fetchCurrentUser();
      setUser(result?.data?.user || null);
      setError(null);
      return result?.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = useCallback(async (payload) => {
    setError(null);
    const result = await registerAccount(payload);
    const authenticatedUser = result?.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const login = useCallback(async (payload) => {
    setError(null);
    const result = await loginAccount(payload);
    const authenticatedUser = result?.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    try {
      await logoutAccount();
    } catch (err) {
      setError(extractApiError(err, 'Failed to sign out cleanly'));
      throw err;
    } finally {
      setUser(null);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      error,
      register,
      login,
      logout,
      refreshUser,
      clearError,
    }),
    [user, loading, error, register, login, logout, refreshUser, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
