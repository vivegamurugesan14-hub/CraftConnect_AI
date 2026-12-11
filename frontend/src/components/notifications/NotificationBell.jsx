import React, { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatters';

export const NotificationBell = () => {
  const { notifications, unreadCount, markNotificationRead, markAllRead } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleOpenItem = async (notif) => {
    if (!notif.isRead) {
      await markNotificationRead(notif._id);
    }
    setOpen(false);
    if (notif.actionUrl) navigate(notif.actionUrl);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-forest-800 hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
            ) : (
              notifications.slice(0, 15).map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleOpenItem(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${
                    !n.isRead ? 'bg-emerald-50/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <span className="text-[10px] text-slate-400 shrink-0">{formatDate(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
