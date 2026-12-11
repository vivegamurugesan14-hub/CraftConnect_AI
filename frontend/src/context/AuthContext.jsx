import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_BASE_URL } from '../services/api';
import { authApi, notificationApi } from '../services/domainServices';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [supplier, setSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationApi.list();
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // ignore if logged out
    }
  }, []);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authApi.me();
      setUser(data.user);
      setCompany(data.company || null);
      setSupplier(data.supplier || null);
      await refreshNotifications();
    } catch {
      setUser(null);
      setCompany(null);
      setSupplier(null);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!user?._id) return undefined;
    const socketUrl = SOCKET_BASE_URL || window.location.origin;
    const socket = io(socketUrl, { withCredentials: true, transports: ['websocket', 'polling'] });
    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);
    });
    return () => socket.disconnect();
  }, [user?._id]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data.user);
    setCompany(data.company || null);
    setSupplier(data.supplier || null);
    await refreshNotifications();
    return data;
  };

  const registerCustomer = async (payload) => {
    const data = await authApi.registerCustomer(payload);
    setUser(data.user);
    setCompany(data.company || null);
    setSupplier(null);
    return data;
  };

  const registerSupplier = async (payload) => {
    const data = await authApi.registerSupplier(payload);
    setUser(data.user);
    setSupplier(data.supplier || null);
    setCompany(null);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setCompany(null);
      setSupplier(null);
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const markNotificationRead = async (id) => {
    await notificationApi.markRead(id);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await notificationApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        supplier,
        loading,
        notifications,
        unreadCount,
        login,
        registerCustomer,
        registerSupplier,
        logout,
        reloadSession: loadSession,
        refreshNotifications,
        markNotificationRead,
        markAllRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
