import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Khôi phục session từ localStorage khi load app
  useEffect(() => {
    const token = localStorage.getItem('cf_token');
    const cached = localStorage.getItem('cf_user');

    if (token && cached) {
      try {
        setUser(JSON.parse(cached));
      } catch {}
    }

    // Verify token với server
    if (token) {
      authAPI.me()
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('cf_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          localStorage.removeItem('cf_token');
          localStorage.removeItem('cf_user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user, token } = res.data;
    localStorage.setItem('cf_token', token);
    localStorage.setItem('cf_user', JSON.stringify(user));
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data);
    const { user, token } = res.data;
    localStorage.setItem('cf_token', token);
    localStorage.setItem('cf_user', JSON.stringify(user));
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem('cf_token');
    localStorage.removeItem('cf_user');
    setUser(null);
  }, []);

  const updateUser = useCallback((updated) => {
    setUser(updated);
    localStorage.setItem('cf_user', JSON.stringify(updated));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
