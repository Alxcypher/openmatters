import { useState, useEffect, useCallback } from 'react';
import { generateToken, hashPassword } from './security';

const SESSION_KEY = 'reparse_session';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [sessionToken, setSessionToken] = useState(null);

  const isAuthenticated = !!user && !!sessionToken;

  // Restore session from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) {
        const session = JSON.parse(stored);
        if (session && session.user && session.token) {
          setUser(session.user);
          setSessionToken(session.token);
        }
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const persistSession = useCallback((userData, token) => {
    const session = { user: userData, token };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setUser(userData);
    setSessionToken(token);
  }, []);

  const login = useCallback(async (email, password) => {
    if (!email || !email.trim()) {
      throw new Error('Email is required');
    }
    if (!password || !password.trim()) {
      throw new Error('Password is required');
    }

    const token = generateToken();
    const userData = {
      email: email.trim(),
      name: email.trim().split('@')[0],
      provider: 'email',
    };

    persistSession(userData, token);
    return userData;
  }, [persistSession]);

  const loginWithGoogle = useCallback(() => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const token = generateToken();
        const userData = {
          email: 'demo@gmail.com',
          name: 'Demo User',
          provider: 'google',
        };

        persistSession(userData, token);
        resolve(userData);
      }, 1200);
    });
  }, [persistSession]);

  const register = useCallback(async (email, password) => {
    if (!email || !email.trim()) {
      throw new Error('Email is required');
    }
    if (!password || !password.trim()) {
      throw new Error('Password is required');
    }

    await hashPassword(password);
    const token = generateToken();
    const userData = {
      email: email.trim(),
      name: email.trim().split('@')[0],
      provider: 'email',
    };

    persistSession(userData, token);
    return userData;
  }, [persistSession]);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setSessionToken(null);
  }, []);

  return {
    user,
    sessionToken,
    isAuthenticated,
    login,
    loginWithGoogle,
    register,
    logout,
  };
}
