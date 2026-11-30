import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { LogOut, Save } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { auth } from '../lib/firebase';
import { updateShopProfile } from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { LanguagePreference } from '../types/domain';
import { PWAInstallButton } from './PWAInstallButton';

export const SettingsView: React.FC = () => {
  const { uid, userEmail, profile } = useAppSelector((s) => s.auth);
  const { setLang } = useLanguage();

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
        <h1 className="text-xl font-bold text-slate-900">Business Settings</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Configure your shop profile, AI agent language, and udhaar alert thresholds.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/src/assets/images/shopkeeper_avatar_1796026520617.jpg"
            alt="Shopkeeper profile"
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {profile?.ownerName || 'Shopkeeper'}
            </p>
            <p className="text-xs text-slate-500 truncate">{userEmail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Shop Name</label>
            <input
              required
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Owner Name</label>
            <input
              required
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
            <input
              required
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Shop Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Preferred AI Language
            </label>
            <select
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.target.value as LanguagePreference)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-emerald-700 focus:outline-none"
            >
              <option value="roman_urdu">Roman Urdu (Recommended)</option>
              <option value="urdu">Urdu (اردو)</option>
              <option value="english">English</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Overdue Udhaar Threshold (Days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={overdueDaysThreshold}
              onChange={(e) => setOverdueDaysThreshold(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Default Low-Stock Threshold
            </label>
            <input
              type="number"
              min="1"
              max="1000"
              value={lowStockDefaultThreshold}
              onChange={(e) => setLowStockDefaultThreshold(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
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
