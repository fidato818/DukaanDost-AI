import React, { useEffect, useState } from 'react';
import { sendPasswordResetEmail, signOut } from 'firebase/auth';
import { Award, CheckCircle2, Lock, LogOut, Mail, MapPin, Phone, Save, Shield, Store, User } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { auth } from '../lib/firebase';
import { updateShopProfile } from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { LanguagePreference } from '../types/domain';
import { PWAInstallButton } from './PWAInstallButton';

const AVATAR_OPTIONS = [
  { id: 'avatar_1', url: '/src/assets/images/shopkeeper_avatar_1796026520617.jpg', label: 'Haji Tariq (Default)' },
  { id: 'avatar_2', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80', label: 'Merchant Style A' },
  { id: 'avatar_3', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80', label: 'Merchant Style B' },
];

export const UserProfileView: React.FC = () => {
  const { uid, userEmail, profile } = useAppSelector((s) => s.auth);
  const { lang, setLang, dir } = useLanguage();

  const [shopName, setShopName] = useState(profile?.shopName || '');
  const [ownerName, setOwnerName] = useState(profile?.ownerName || '');
  const [city, setCity] = useState(profile?.city || 'Lahore');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [languagePreference, setLanguagePreference] = useState<LanguagePreference>(
    profile?.languagePreference || lang || 'roman_urdu'
  );
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(
    AVATAR_OPTIONS[0].url
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setShopName(profile.shopName);
    setOwnerName(profile.ownerName);
    setCity(profile.city);
    setPhone(profile.phone);
    setLanguagePreference(profile.languagePreference);
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await updateShopProfile(uid, {
        shopName: shopName.trim() || 'Kiryana Store',
        ownerName: ownerName.trim() || 'Shopkeeper',
        city: city.trim() || 'Lahore',
        phone: phone.trim(),
        languagePreference,
      });
      setLang(languagePreference);
      setSavedMsg('User profile & shop settings successfully updated in Cloud Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendResetPassword = async () => {
    if (!userEmail) return;
    setErrorMsg(null);
    setSavedMsg(null);
    try {
      await sendPasswordResetEmail(auth, userEmail);
      setSavedMsg(`Password reset link sent to ${userEmail}. Check your inbox.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send password reset email.');
    }
  };

  return (
    <div dir={dir} className="max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-[#f5f5f6]">
          User Profile &amp; Shop Owner Account
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9aa0ab]">
          Manage your verified shopkeeper credentials, store identity, security settings, and language preferences.
        </p>
      </div>

      {/* Hero Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6 transition-colors">
        <div className="flex items-center gap-5 min-w-0">
          <div className="relative shrink-0">
            <img
              src={selectedAvatarUrl}
              alt="Shopkeeper avatar"
              referrerPolicy="no-referrer"
              className="h-20 w-20 rounded-2xl object-cover border-2 border-emerald-700/30 shadow-xs"
            />
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 text-white text-[11px] shadow-xs" title="Verified Owner">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-[#f5f5f6] truncate">
                {profile?.ownerName || ownerName || 'Shopkeeper'}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                <Shield className="h-3 w-3" />
                Verified Firestore Store
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#9aa0ab] flex items-center gap-1.5 truncate">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              {userEmail || 'owner@dukaandost.pk'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9aa0ab] flex items-center gap-1.5 truncate">
              <Store className="h-3.5 w-3.5 shrink-0" />
              {profile?.shopName || shopName || 'Kiryana Store'} · {profile?.city || city}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121316] px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-[#f5f5f6] hover:bg-slate-50 dark:hover:bg-[#24272d] cursor-pointer transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Avatar Picker */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 space-y-4 transition-colors">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
          Shopkeeper Avatar Style
        </h3>
        <div className="flex flex-wrap items-center gap-4">
          {AVATAR_OPTIONS.map((avatar) => (
            <button
              key={avatar.id}
              type="button"
              onClick={() => setSelectedAvatarUrl(avatar.url)}
              className={`flex items-center gap-3 rounded-xl border p-2.5 transition-all cursor-pointer ${
                selectedAvatarUrl === avatar.url
                  ? 'border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 shadow-xs'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#121316] text-slate-600 dark:text-[#9aa0ab] hover:border-slate-300'
              }`}
            >
              <img src={avatar.url} alt={avatar.label} className="h-10 w-10 rounded-lg object-cover" />
              <span className="text-xs font-medium">{avatar.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Profile Edit Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-6 space-y-5 transition-colors"
      >
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
              Store &amp; Personal Details
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#9aa0ab]">
              Update your shop name, contact number, and default language preference.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md">
            UID: {uid?.slice(0, 10)}...
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Shop Name
            </label>
            <div className="relative">
              <Store className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] pl-9 pr-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Owner Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] pl-9 pr-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              City / Locality
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] pl-9 pr-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Shop Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] pl-9 pr-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-[#9aa0ab] mb-1">
              Preferred AI Agent &amp; Interface Language
            </label>
            <select
              value={languagePreference}
              onChange={(e) => setLanguagePreference(e.target.value as LanguagePreference)}
              className="h-11 w-full rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] px-3 text-sm text-slate-900 dark:text-[#f5f5f6] focus:border-emerald-700 focus:bg-white dark:focus:bg-[#191b1f] focus:outline-none"
            >
              <option value="roman_urdu">Roman Urdu (Recommended)</option>
              <option value="urdu">Urdu (اردو)</option>
              <option value="english">English</option>
            </select>
          </div>
        </div>

        {savedMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200">
            {savedMsg}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-xs font-medium text-rose-800 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={handleSendResetPassword}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-[#9aa0ab] hover:text-slate-900 dark:hover:text-white cursor-pointer underline"
          >
            <Lock className="h-3.5 w-3.5" />
            Send Password Reset Email
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving Profile...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
