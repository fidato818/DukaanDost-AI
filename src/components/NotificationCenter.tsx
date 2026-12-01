import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  FileCheck2,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { usePushNotifications, type ShopNotification } from '../hooks/usePushNotifications';
import { useAppDispatch } from '../store';
import { setActiveTab } from '../store/shopSlice';

export const NotificationCenter: React.FC = () => {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    permission,
    prefs,
    notifications,
    unreadCount,
    customToast,
    dismissToast,
    requestPermissionAndEnable,
    markRead,
    markAllRead,
    sendTestNotification,
  } = usePushNotifications();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleSelectAlert = (item: ShopNotification) => {
    markRead(item.id);
    dispatch(setActiveTab(item.targetTab));
    setOpen(false);
  };

  const renderCategoryIcon = (category: ShopNotification['category']) => {
    switch (category) {
      case 'low_stock':
        return <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />;
      case 'draft_po':
        return <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />;
      case 'overdue_udhaar':
        return <Users className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />;
      default:
        return <FileCheck2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" />;
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifications and Push Alerts"
        aria-expanded={open}
        title="Push Notifications"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] text-slate-700 dark:text-[#f5f5f6] hover:bg-slate-100 dark:hover:bg-[#24272d] transition-colors cursor-pointer"
      >
        <Bell className="h-3.5 w-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-700 px-1 text-[10px] font-semibold text-white tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-label="Shop notifications"
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#191b1f] shadow-xl z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
                  AI Alerts &amp; Push
                </p>
                <p className="text-[11px] text-slate-500 dark:text-[#9aa0ab]">
                  {permission === 'granted' && prefs.enabled
                    ? 'Browser push alerts active'
                    : 'In-app & optional browser push alerts'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    title="Mark all read"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Read all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Push Permission & Test Controls */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-[#121316]/60 px-4 py-2.5">
              {permission !== 'granted' || !prefs.enabled ? (
                <button
                  type="button"
                  onClick={requestPermissionAndEnable}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer"
                >
                  <BellRing className="h-3.5 w-3.5" />
                  Enable Push Notifications
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <BellRing className="h-3.5 w-3.5" />
                  Push Notifications On
                </span>
              )}

              <button
                type="button"
                onClick={sendTestNotification}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#191b1f] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-[#e5e5e7] hover:bg-slate-100 dark:hover:bg-[#24272d] transition-colors cursor-pointer"
              >
                <Send className="h-3 w-3" />
                Test Alert
              </button>
            </div>

            {/* Alerts List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-white/8">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-[#9aa0ab]">
                  All inventory, udhaar, and daily closing checks look healthy.
                </div>
              ) : (
                notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectAlert(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer ${
                      item.read ? 'opacity-70' : 'bg-emerald-50/30 dark:bg-emerald-950/15'
                    }`}
                  >
                    <div className="mt-0.5">{renderCategoryIcon(item.category)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-[#f5f5f6] truncate">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-[#9aa0ab] line-clamp-2">
                        {item.body}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-400 dark:text-[#777b86]">
                        {item.timestamp} · Tap to open
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-intrusive In-App Push Toast */}
      <AnimatePresence>
        {customToast && (
          <motion.div
            key={customToast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm rounded-2xl border border-emerald-500/30 bg-[#17191c] text-white p-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <BellRing className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">{customToast.title}</p>
                  <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                    {customToast.body}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
