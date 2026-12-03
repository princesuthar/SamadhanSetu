import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, []);

  // Login function
  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { success, data } = response.data;

    if (success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        accountStatus: data.accountStatus
      }));
      setUser({
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        accountStatus: data.accountStatus
      });
      setToken(data.token);
    }

    return { success, data: response.data.data, message: response.data.message };
  };

  // Register function
  const register = async (name, email, password, role, contact) => {
    const response = await api.post('/auth/register', { name, email, password, role, contact });
    const { success, data } = response.data;

    if (success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify({
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        accountStatus: data.accountStatus
      }));
      setUser({
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        accountStatus: data.accountStatus
      });
      setToken(data.token);
    }

    return { success, data: response.data.data, message: response.data.message };
  };

  // Logout function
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
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;