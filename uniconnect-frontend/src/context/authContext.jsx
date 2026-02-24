import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authAPI } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore auth on app start
  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (token && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
      } else {
        setUser(null);
      }
    } catch (e) {
      console.error('Failed to restore auth from localStorage:', e);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    try {
      console.log('Login attempt for:', credentials?.email);

      const res = await authAPI.login(credentials);
      console.log('Login response:', res.data);

      const token = res.data?.token;
      const loggedInUser = res.data?.user;

      if (!token || !loggedInUser) {
        throw new Error('Login response missing token or user');
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(loggedInUser));

      setUser(loggedInUser);
      return res.data;
    } catch (err) {
      console.error('Login error:', err?.response?.data || err.message);
      throw new Error(err?.response?.data?.message || 'Login failed');
    }
  };

  const adminLogin = async (credentials) => {
    try {
      const res = await authAPI.adminLogin(credentials);

      const token = res.data?.token;
      const loggedInUser = res.data?.user;

      if (!token || !loggedInUser) {
        throw new Error('Login response missing token or user');
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(loggedInUser));

      setUser(loggedInUser);
      return res.data;
    } catch (err) {
      console.error('Admin login error:', err?.response?.data || err.message);
      throw new Error(err?.response?.data?.message || 'Admin login failed');
    }
  };

  const register = async (userData) => {
  try {
    console.log("Register attempt payload:", userData);

    const res = await authAPI.register(userData);
    console.log("Register response:", res.data);

    const token = res.data?.token;
    const registeredUser = res.data?.user;

    if (token && registeredUser) {
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(registeredUser));
      setUser(registeredUser);
    }

    return res.data;
  } catch (err) {
    const data = err?.response?.data;

    console.error("Register error:", data || err.message);

    // ✅ Common patterns: { message }, { errors: [...] }, { error }
    const message =
      data?.message ||
      (Array.isArray(data?.errors) && (data.errors[0]?.message || data.errors[0])) ||
      data?.error ||
      "Registration failed";

    return { success: false, message, errors: data?.errors || [] };
  }
};


  // ✅ FIX: logout should NOT use navigate here (not available in context)
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);

    // Redirect safely without react-router hook
    window.location.href = '/login';
  };

  const updateUser = (newUser) => {
    setUser(newUser);
    localStorage.setItem('user', JSON.stringify(newUser));
  };

  const value = useMemo(
    () => ({
      user,
      setUser,
      updateUser,
      loading,
      login,
      adminLogin,
      register, // ✅ IMPORTANT: expose register
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
