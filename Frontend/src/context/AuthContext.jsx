import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const normalizeUser = (data) => ({
  id: data.id || data._id,
  name: data.name,
  email: data.email,
  role: data.role,
  accountStatus: data.accountStatus,
  contact: data.contact
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistSession = (userData, authToken) => {
    const normalized = normalizeUser(userData);
    localStorage.setItem('user', JSON.stringify(normalized));
    setUser(normalized);
    if (authToken) {
      localStorage.setItem('token', authToken);
      setToken(authToken);
    }
    return normalized;
  };

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) return null;
    try {
      const response = await api.get('/auth/me');
      if (response.data?.success && response.data?.data) {
        return persistSession(response.data.data);
      }
    } catch (err) {
      // Handled by interceptor if 401
    }
    return null;
  }, []);

  // Load user from localStorage on mount and sync status with server
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          localStorage.removeItem('user');
        }
        await refreshUser();
      }

      setLoading(false);
    };

    initAuth();
  }, [refreshUser]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { success, data, message } = response.data;

      if (success && data) {
        persistSession(data, data.token);
      }

      return { success, data, message };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please check your credentials.'
      };
    }
  };

  const register = async (name, email, password, role, contact) => {
    try {
      const response = await api.post('/auth/register', { name, email, password, role, contact });
      const { success, data, message } = response.data;

      if (success && data) {
        persistSession(data, data.token);
      }

      return { success, data, message };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Please try again.'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setToken(null);
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    refreshUser,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
