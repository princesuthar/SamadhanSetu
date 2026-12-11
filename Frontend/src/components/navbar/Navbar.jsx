import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, Menu, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

// Quick links shown next to the logo. Add other roles' links here as needed.
const NAV_LINKS = {
  university: [
    ['Assigned Challenges', '/university/challenges'],
    ['Profile', '/university/profile'],
    ['Expertise', '/university/expertise'],
  ],
  admin: [
    ['Proposals', '/admin/proposals'],
  ],
};

const Navbar = ({ role, onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const dropdownRef = useRef(null);
  const notificationUserId = useRef(user?.id);
  const userId = user?.id;
  notificationUserId.current = userId;

  const fetchNotifications = useCallback(async () => {
    const requestedUserId = userId;
    if (!requestedUserId) return;
    try {
      setLoadingNotifs(true);
      const res = await api.get('/notifications');
      if (notificationUserId.current !== requestedUserId) return;
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Unable to load notifications.');
      }
      const items = res.data.data || [];
      setNotifications(items);
      setUnreadCount(
        typeof res.data.unreadCount === 'number'
          ? res.data.unreadCount
          : items.filter((n) => !n.read).length
      );
      setNotificationError('');
    } catch (err) {
      if (notificationUserId.current !== requestedUserId) return;
      setNotificationError(
        err.response?.data?.message || err.message || 'Unable to load notifications.'
      );
    } finally {
      if (notificationUserId.current === requestedUserId) {
        setLoadingNotifs(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    setNotifications([]);
    setUnreadCount(0);
    setDropdownOpen(false);
    setNotificationError('');
    setLoadingNotifs(false);
    if (!userId) return undefined;

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [userId, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id) => {
    const requestedUserId = userId;
    if (!requestedUserId) return;
    try {
      const res = await api.put(`/notifications/${id}/read`);
      if (notificationUserId.current !== requestedUserId) return;
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Unable to mark notification as read.');
      }
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setNotificationError('');
    } catch (err) {
      if (notificationUserId.current !== requestedUserId) return;
      setNotificationError(
        err.response?.data?.message || err.message || 'Unable to mark notification as read.'
      );
    }
  };

  const handleMarkAllRead = async () => {
    const requestedUserId = userId;
    if (!requestedUserId) return;
    try {
      const res = await api.put('/notifications/read-all');
      if (notificationUserId.current !== requestedUserId) return;
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Unable to mark notifications as read.');
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      setNotificationError('');
    } catch (err) {
      if (notificationUserId.current !== requestedUserId) return;
      setNotificationError(
        err.response?.data?.message || err.message || 'Unable to mark notifications as read.'
      );
    }
  };

  const handleDelete = async (id) => {
    const requestedUserId = userId;
    if (!requestedUserId) return;
    try {
      const res = await api.delete(`/notifications/${id}`);
      if (notificationUserId.current !== requestedUserId) return;
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Unable to delete notification.');
      }
      const target = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setNotificationError('');
    } catch (err) {
      if (notificationUserId.current !== requestedUserId) return;
      setNotificationError(
        err.response?.data?.message || err.message || 'Unable to delete notification.'
      );
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleColors = {
    citizen: 'bg-emerald-600',
    university: 'bg-indigo-600',
    industry: 'bg-purple-600',
    admin: 'bg-rose-600'
  };

  const statusBadge = {
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    suspended: 'bg-red-50 text-red-700 border-red-200'
  };

  const links = NAV_LINKS[role] || [];

  return (
    <nav className="genesis-nav genesis-container fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-4">
      <div className="flex items-center space-x-3 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-md text-gray-600 hover:bg-gray-100 shrink-0"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <Link to={`/dashboard/${role}`} className="text-xl font-bold text-gray-900 tracking-tight shrink-0">
          Samadhan<span className="text-indigo-600">Setu</span>
        </Link>
        <span className={`genesis-chip shrink-0 ${roleColors[role] || 'bg-gray-600'}`}>
          {role?.toUpperCase()}
        </span>

        {links.length > 0 && (
          <div className="hidden xl:flex items-center space-x-4 pl-3 whitespace-nowrap">
            {links.map(([text, path]) => (
              <Link
                key={path}
                to={path}
                className="text-sm font-medium text-gray-600 hover:text-indigo-600"
              >
                {text}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center space-x-3 shrink-0">
        {user?.accountStatus && (
          <span
            className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
              statusBadge[user.accountStatus] || 'bg-gray-100 text-gray-700 border-gray-200'
            }`}
          >
            {user.accountStatus}
          </span>
        )}

        {/* Notification Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => {
              const next = !dropdownOpen;
              setDropdownOpen(next);
              if (next) fetchNotifications();
            }}
            className="relative p-2 rounded-lg text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[11px] font-bold">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                  <p className="text-xs text-gray-500">
                    {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {notificationError && (
                <div role="alert" className="flex items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">
                  <span>{notificationError}</span>
                  <button
                    type="button"
                    onClick={fetchNotifications}
                    className="shrink-0 font-semibold underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                {loadingNotifs && notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500">
                    Loading notifications...
                  </div>
                ) : notifications.length === 0 && !notificationError ? (
                  <div className="p-6 text-center text-sm text-gray-500">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      className={`p-3.5 flex items-start justify-between gap-2 transition-colors ${
                        notif.read ? 'bg-white' : 'bg-indigo-50/50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {!notif.read && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                          )}
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {notif.title}
                          </p>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 break-words">
                          {notif.message}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">
                          {new Date(notif.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!notif.read && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsRead(notif._id)}
                            title="Mark as read"
                            className="p-1 rounded text-indigo-600 hover:bg-indigo-100"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(notif._id)}
                          title="Delete notification"
                          className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <span className="hidden md:inline text-sm font-medium text-gray-700">
          {user?.name}
        </span>

        <button
          type="button"
          onClick={handleLogout}
          className="genesis-btn-secondary text-sm gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;