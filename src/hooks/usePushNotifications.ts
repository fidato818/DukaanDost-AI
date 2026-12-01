import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatPkr, getPakistanDateKey } from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { NavTab } from '../store/shopSlice';

export interface NotificationPrefs {
  enabled: boolean;
  lowStockAlerts: boolean;
  overdueUdhaarAlerts: boolean;
  dailyClosingReminder: boolean;
}

export interface ShopNotification {
  id: string;
  title: string;
  body: string;
  category: 'low_stock' | 'draft_po' | 'overdue_udhaar' | 'closing' | 'system';
  targetTab: NavTab;
  severity: 'info' | 'warning' | 'success';
  timestamp: string;
  read: boolean;
}

const PREFS_STORAGE_KEY = 'dukaandost_push_prefs_v1';
const SENT_LOG_STORAGE_KEY = 'dukaandost_push_sent_v1';

const DEFAULT_PREFS: NotificationPrefs = {
  enabled: false,
  lowStockAlerts: true,
  overdueUdhaarAlerts: true,
  dailyClosingReminder: true,
};

function loadPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadSentKeys(): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_LOG_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function usePushNotifications() {
  const products = useAppSelector((s) => s.inventory.products);
  const purchases = useAppSelector((s) => s.transactions.purchases);
  const customers = useAppSelector((s) => s.transactions.customers);
  const sales = useAppSelector((s) => s.transactions.sales);
  const profile = useAppSelector((s) => s.auth.profile);

  const isSupported = typeof window !== 'undefined' && 'Notification' in window;
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    isSupported ? Notification.permission : 'denied'
  );
  const [prefs, setPrefs] = useState<NotificationPrefs>(loadPrefs);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [customToast, setCustomToast] = useState<{
    id: string;
    title: string;
    body: string;
  } | null>(null);
  const sentKeysRef = useRef<Set<string>>(loadSentKeys());

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage restrictions
    }
  }, [prefs]);

  const dispatchNativeNotification = useCallback(
    async (title: string, body: string, tag?: string) => {
      // Always display subtle in-app notification banner fallback for iframe/preview environments
      setCustomToast({ id: `${Date.now()}`, title, body });

      if (!isSupported || Notification.permission !== 'granted') {
        return false;
      }

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              badge: '/icon.svg',
              tag: tag || 'dukaandost-alert',
            });
            return true;
          }
        }
      } catch {
        // Fall through to window.Notification
      }

      try {
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          tag: tag || 'dukaandost-alert',
        });
        return true;
      } catch {
        return false;
      }
    },
    [isSupported]
  );

  const requestPermissionAndEnable = useCallback(async () => {
    if (!isSupported) {
      setPrefs((prev) => ({ ...prev, enabled: true }));
      setCustomToast({
        id: `${Date.now()}`,
        title: 'In-App Alerts Active',
        body: 'Browser push is unavailable here, so DukaanDost will show live in-app shop alerts.',
      });
      return 'denied' as NotificationPermission;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        setPrefs((prev) => ({ ...prev, enabled: true }));
        await dispatchNativeNotification(
          `${profile?.shopName || 'DukaanDost AI'} Alerts Enabled`,
          'You will receive real-time low-stock, draft PO, and overdue udhaar alerts.',
          'dukaandost-welcome'
        );
      } else {
        setPrefs((prev) => ({ ...prev, enabled: true }));
        setCustomToast({
          id: `${Date.now()}`,
          title: 'In-App Alerts Enabled',
          body: 'Browser notification permission was blocked; alerts remain active inside the workspace.',
        });
      }
      return result;
    } catch {
      setPrefs((prev) => ({ ...prev, enabled: true }));
      return 'denied' as NotificationPermission;
    }
  }, [dispatchNativeNotification, isSupported, profile?.shopName]);

  const updatePrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const notifications = useMemo<ShopNotification[]>(() => {
    const items: ShopNotification[] = [];
    const todayKey = getPakistanDateKey();
    const overdueDays = profile?.overdueDaysThreshold ?? 14;
    const nowMs = Date.now();

    if (prefs.lowStockAlerts) {
      const lowStock = products.filter((p) => p.stockQty <= p.reorderLevel);
      if (lowStock.length > 0) {
        const preview = lowStock
          .slice(0, 2)
          .map((p) => `${p.name} (${p.stockQty} ${p.unit})`)
          .join(', ');
        const id = `low-stock-${todayKey}-${lowStock.length}`;
        items.push({
          id,
          title: `${lowStock.length} item${lowStock.length > 1 ? 's' : ''} below reorder threshold`,
          body: `${preview}${lowStock.length > 2 ? ` +${lowStock.length - 2} more` : ''}`,
          category: 'low_stock',
          targetTab: 'inventory',
          severity: 'warning',
          timestamp: 'Live Inventory AI',
          read: readIds.has(id),
        });
      }

      const draftPos = purchases.filter((p) => p.status === 'draft_po');
      if (draftPos.length > 0) {
        const totalPo = draftPos.reduce((s, p) => s + p.totalAmountPkr, 0);
        const id = `draft-po-${todayKey}-${draftPos.length}`;
        items.push({
          id,
          title: `${draftPos.length} AI replenishment PO awaiting approval`,
          body: `Total estimated restock value ${formatPkr(totalPo)}`,
          category: 'draft_po',
          targetTab: 'purchases',
          severity: 'info',
          timestamp: 'Replenishment AI',
          read: readIds.has(id),
        });
      }
    }

    if (prefs.overdueUdhaarAlerts) {
      const overdue = customers.filter((c) => {
        if (c.outstandingBalancePkr <= 0 || !c.lastTransactionAt) return false;
        const diffDays = (nowMs - new Date(c.lastTransactionAt).getTime()) / (1000 * 60 * 60 * 24);
        return diffDays >= overdueDays;
      });
      if (overdue.length > 0) {
        const totalOverdue = overdue.reduce((s, c) => s + c.outstandingBalancePkr, 0);
        const id = `overdue-udhaar-${todayKey}-${overdue.length}`;
        items.push({
          id,
          title: `${overdue.length} overdue udhaar account${overdue.length > 1 ? 's' : ''}`,
          body: `${formatPkr(totalOverdue)} outstanding beyond ${overdueDays} days`,
          category: 'overdue_udhaar',
          targetTab: 'customers',
          severity: 'warning',
          timestamp: 'Udhaar Khata AI',
          read: readIds.has(id),
        });
      }
    }

    if (prefs.dailyClosingReminder && sales.length > 0) {
      const todaySales = sales.filter(
        (s) => s.createdAt && getPakistanDateKey(new Date(s.createdAt)) === todayKey
      );
      if (todaySales.length > 0) {
        const todayRevenue = todaySales.reduce((s, x) => s + x.totalAmountPkr, 0);
        const id = `daily-closing-${todayKey}`;
        items.push({
          id,
          title: 'Daily closing summary ready',
          body: `${todaySales.length} receipt(s) · ${formatPkr(todayRevenue)} recorded on ${todayKey}`,
          category: 'closing',
          targetTab: 'reports',
          severity: 'success',
          timestamp: `PKT ${todayKey}`,
          read: readIds.has(id),
        });
      }
    }

    return items;
  }, [customers, prefs, products, profile?.overdueDaysThreshold, purchases, readIds, sales]);

  // Automatically trigger browser push notification once per unique alert key when enabled
  useEffect(() => {
    if (!prefs.enabled || permission !== 'granted') return;
    let changed = false;
    for (const item of notifications) {
      if (item.category === 'closing') continue;
      if (!sentKeysRef.current.has(item.id)) {
        sentKeysRef.current.add(item.id);
        changed = true;
        void dispatchNativeNotification(item.title, item.body, item.id);
        break; // Avoid spamming multiple native notifications in one render cycle
      }
    }
    if (changed) {
      try {
        localStorage.setItem(
          SENT_LOG_STORAGE_KEY,
          JSON.stringify(Array.from(sentKeysRef.current).slice(-30))
        );
      } catch {
        // Ignore storage error
      }
    }
  }, [dispatchNativeNotification, notifications, permission, prefs.enabled]);

  useEffect(() => {
    if (!customToast) return;
    const timer = window.setTimeout(() => setCustomToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [customToast]);

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setReadIds(new Set(notifications.map((n) => n.id)));
  }, [notifications]);

  const sendTestNotification = useCallback(async () => {
    const lowStockCount = products.filter((p) => p.stockQty <= p.reorderLevel).length;
    const title = `${profile?.shopName || 'DukaanDost AI'} · Live Alert`;
    const body =
      lowStockCount > 0
        ? `Inventory AI detected ${lowStockCount} low-stock item(s) ready for replenishment PO review.`
        : 'All specialized AI agents are synced and monitoring sales, stock, and udhaar.';
    await dispatchNativeNotification(title, body, `test-${Date.now()}`);
  }, [dispatchNativeNotification, products, profile?.shopName]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    isSupported,
    permission,
    prefs,
    notifications,
    unreadCount,
    customToast,
    dismissToast: () => setCustomToast(null),
    requestPermissionAndEnable,
    updatePrefs,
    markRead,
    markAllRead,
    sendTestNotification,
  };
}
