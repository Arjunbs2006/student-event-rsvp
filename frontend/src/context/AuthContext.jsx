import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);
const TOKEN_KEY = 'ventryx_auth_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const setSession = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem(TOKEN_KEY, newToken);
      setToken(newToken);
      setUser(newUser);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      setUser(null);
    }
  }, []);

  const logout = useCallback(() => {
    setSession('', null);
  }, [setSession]);

  // Verify existing token on mount
  useEffect(() => {
    let active = true;
    async function hydrateSession() {
      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (res.ok && data.success && active) {
          setUser(data.user);
        } else if (active) {
          setSession('', null);
        }
      } catch (err) {
        console.warn('Auth session check skipped:', err.message);
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    hydrateSession();
    return () => { active = false; };
  }, [token, setSession]);

  const authFetch = useCallback(async (url, options = {}) => {
    const headers = { ...(options.headers || {}) };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 && token) {
      // Clear stale token if expired
      setSession('', null);
    }
    return res;
  }, [token, setSession]);

  const login = async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Sign in failed.');
    setSession(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Account creation failed.');
    setSession(data.token, data.user);
    return data;
  };

  const sendOtp = async (email) => {
    const res = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to send verification code.');
    return data;
  };

  const verifyOtp = async (payload) => {
    const res = await fetch('/api/auth/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'OTP verification failed.');
    setSession(data.token, data.user);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authLoading,
        login,
        register,
        sendOtp,
        verifyOtp,
        logout,
        authFetch,
        setSession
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
