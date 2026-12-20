import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setStudent(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.getMe();
      setStudent(data.student);
    } catch {
      setStoredToken(null);
      setStudent(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (userId) => {
    const data = await api.login(userId);
    setStoredToken(data.token);
    setStudent(data.student);
    return data;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setStoredToken(data.token);
    setStudent(data.student);
    return data;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await api.updateMe(payload);
    setStudent(data.student);
    return data;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setStudent(null);
  }, []);

  return (
    <AuthContext.Provider value={{ student, loading, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
