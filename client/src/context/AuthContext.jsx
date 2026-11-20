import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('login'); // 'login' or 'register'

  // Persistent session check on mount via HttpOnly cookie
  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const response = await api.get('/auth/me');
        if (isMounted && response.data?.success && response.data?.user) {
          setUser(response.data.user);
        }
      } catch (err) {
        // Unauthenticated - normal initial state if not logged in
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const openLogin = () => {
    setAuthError(null);
    setModalMode('login');
    setIsModalOpen(true);
  };

  const openRegister = () => {
    setAuthError(null);
    setModalMode('register');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setAuthError(null);
  };

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const response = await api.post('/auth/login', { email, password });
      if (response.data?.success && response.data?.user) {
        setUser(response.data.user);
        closeModal();
        return { success: true };
      }
      return { success: false, message: response.data?.message || 'Login failed' };
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  const register = async ({ username, email, password, displayName }) => {
    setAuthError(null);
    try {
      const response = await api.post('/auth/register', {
        username,
        email,
        password,
        displayName,
      });
      if (response.data?.success && response.data?.user) {
        setUser(response.data.user);
        closeModal();
        return { success: true };
      }
      return { success: false, message: response.data?.message || 'Registration failed' };
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Registration failed. Please check your details.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout API error:', err.message);
    } finally {
      setUser(null);
    }
  };

  const refreshUser = async () => {
    try {
      const response = await api.get('/auth/me');
      if (response.data?.success && response.data?.user) {
        setUser(response.data.user);
      }
    } catch (err) {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        isModalOpen,
        modalMode,
        setModalMode,
        openLogin,
        openRegister,
        closeModal,
        login,
        register,
        logout,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
