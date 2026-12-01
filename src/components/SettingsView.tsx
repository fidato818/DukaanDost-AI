import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { BellRing, LogOut, Save, Send } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { auth } from '../lib/firebase';
import { updateShopProfile } from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { LanguagePreference } from '../types/domain';
import { PWAInstallButton } from './PWAInstallButton';

export const SettingsView: React.FC = () => {
  const { uid, userEmail, profile } = useAppSelector((s) => s.auth);
  const { setLang } = useLanguage();
  const {
    permission,
    prefs,
    requestPermissionAndEnable,
    updatePrefs,
    sendTestNotification,
  } = usePushNotifications();

  const [shopName, setShopName] = useState(profile?.shopName || '');
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [city, setCity] = useState(profile?.city || 'Lahore');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [languagePreference, setLanguagePreference] = useState<LanguagePreference>(
    profile?.languagePreference || 'roman_urdu'
  );
  const [overdueDaysThreshold, setOverdueDaysThreshold] = useState(
    String(profile?.overdueDaysThreshold || 14)
  );
  const [lowStockDefaultThreshold, setLowStockDefaultThreshold] = useState(
    String(profile?.lowStockDefaultThreshold || 10)
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setShopName(profile.shopName);
    setOwnerName(profile.ownerName);
    setCity(profile.city);
    setPhone(profile.phone);
    setLanguagePreference(profile.languagePreference);
    setOverdueDaysThreshold(String(profile.overdueDaysThreshold));
    setLowStockDefaultThreshold(String(profile.lowStockDefaultThreshold));
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await updateShopProfile(uid, {
        shopName: shopName.trim() || 'Kiryana Store',
        ownerName: ownerName.trim() || 'Shopkeeper',
        city: city.trim() || 'Lahore',
        phone: phone.trim(),
        languagePreference,
        overdueDaysThreshold: Math.max(1, Math.min(365, Number(overdueDaysThreshold) || 14)),
        lowStockDefaultThreshold: Math.max(1, Math.min(1000, Number(lowStockDefaultThreshold) || 10)),
      });
      setLang(languagePreference);
      setSavedMsg('Business settings updated in Cloud Firestore.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-[#f5f5f6]">Business Settings</h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9aa0ab]">
          Configure your shop profile, AI agent language, push alerts, and udhaar thresholds.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/src/assets/images/shopkeeper_avatar_1796026520617.jpg"
            alt="Shopkeeper profile"
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-full object-cover border border-slate-200 dark:border-white/15 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6] truncate">
              {profile?.ownerName || 'Shopkeeper'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9aa0ab] truncate">{userEmail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#e5e5e7] hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Push Notifications & Proactive Alert Preferences */}
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
                Push Notifications
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9aa0ab]">
                Browser status: <span className="font-mono">{permission}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={requestPermissionAndEnable}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5" />
              {permission === 'granted' && prefs.enabled ? 'Push Enabled' : 'Enable Push'}
            </button>
            <button
              type="button"
              onClick={sendTestNotification}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/15 px-3 py-2 text-xs font-medium text-slate-700 dark:text-[#e5e5e7] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Test Alert
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
          {[
            {
              key: 'lowStockAlerts' as const,
              label: 'Low-Stock & Draft PO Alerts',
              value: prefs.lowStockAlerts,
            },
            {
              key: 'overdueUdhaarAlerts' as const,
              label: 'Overdue Udhaar Alerts',
              value: prefs.overdueUdhaarAlerts,
            },
            {
              key: 'dailyClosingReminder' as const,
              label: 'Daily Closing Summary',
              value: prefs.dailyClosingReminder,
            },
          ].map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#121316] px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-[#e5e5e7] cursor-pointer"
            >
              <span>{toggle.label}</span>
              <input
                type="checkbox"
                checked={toggle.value}
                onChange={(e) => updatePrefs({ [toggle.key]: e.target.checked })}
                className="h-4 w-4 accent-emerald-700 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Shop Name
            </label>
            <input
              required
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Owner Name
            </label>
            <input
              required
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              City
            </label>
            <input
              required
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Shop Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Preferred AI Language
            </label>
            <select
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.target.value as LanguagePreference)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:outline-none"
            >
              <option value="roman_urdu">Roman Urdu (Recommended)</option>
              <option value="urdu">Urdu (اردو)</option>
              <option value="english">English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Overdue Udhaar Threshold (Days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={overdueDaysThreshold}
              onChange={(e) => setOverdueDaysThreshold(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Default Low-Stock Threshold
            </label>
            <input
              type="number"
              min="1"
              max="1000"
              value={lowStockDefaultThreshold}
              onChange={(e) => setLowStockDefaultThreshold(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
            {savedMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};
