import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Bot,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShoppingBag,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { TRANSLATIONS } from '../i18n/translations';
import { getPakistanDateKey, updateShopProfile } from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { clearConversationHistory } from '../store/slices/agentSlice';
import { setActiveTab, type NavTab } from '../store/shopSlice';
import type { LanguagePreference } from '../types/domain';
import { AssistantView } from './AssistantView';
import { CustomersUdhaarView } from './CustomersUdhaarView';
import { DashboardView } from './DashboardView';
import { InventoryView } from './InventoryView';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NotificationCenter } from './NotificationCenter';
import { OfflineBanner, PWAInstallButton } from './PWAInstallButton';
import { PurchasesView } from './PurchasesView';
import { ReportsView } from './ReportsView';
import { SalesView } from './SalesView';
import { SettingsView } from './SettingsView';
import { TransactionHistoryView } from './TransactionHistoryView';
import { UserProfileView } from './UserProfileView';

interface NavItem {
  id: NavTab;
  group: 'operations' | 'records' | 'system';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'assistant', group: 'operations', icon: Bot },
  { id: 'dashboard', group: 'operations', icon: LayoutDashboard },
  { id: 'sales', group: 'operations', icon: ShoppingBag },
  { id: 'purchases', group: 'records', icon: Receipt },
  { id: 'inventory', group: 'records', icon: Package },
  { id: 'customers', group: 'records', icon: Users },
  { id: 'transactions', group: 'records', icon: History },
  { id: 'reports', group: 'system', icon: BarChart3 },
  { id: 'profile', group: 'system', icon: User },
  { id: 'settings', group: 'system', icon: Settings },
];

export const AppShell: React.FC = () => {
  const dispatch = useAppDispatch();
  const activeTab = useAppSelector((s) => s.shop.activeTab);
  const { uid, emailVerified, profile, dataLoading } = useAppSelector((s) => s.auth);
  const agentMessages = useAppSelector((s) => s.agent.messages);
  const products = useAppSelector((s) => s.inventory.products);
  const purchases = useAppSelector((s) => s.transactions.purchases);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, dir } = useLanguage();
  const t = TRANSLATIONS[lang];

  const handleWorkspaceLanguageChange = (next: LanguagePreference) => {
    setLang(next);
    if (agentMessages.length === 1 && agentMessages[0].id === 'welcome_msg') {
      dispatch(
        clearConversationHistory({
          shopName: profile?.shopName,
          languagePreference: next,
        })
      );
    }
    if (uid && emailVerified) {
      updateShopProfile(uid, { languagePreference: next }).catch((err) => {
        console.error('Failed to persist language preference:', err);
      });
    }
  };

  const lowStockCount = products.filter((p) => p.stockQty <= p.reorderLevel).length;
  const draftPoCount = purchases.filter((p) => p.status === 'draft_po').length;

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMoreOpen]);

  const selectTab = (tab: NavTab) => {
    dispatch(setActiveTab(tab));
    setMobileMoreOpen(false);
  };

  const getQuietCount = (id: NavTab): string | null => {
    if (id === 'inventory' && lowStockCount > 0) return `${lowStockCount} low`;
    if (id === 'purchases' && draftPoCount > 0) return `${draftPoCount} PO`;
    return null;
  };

  const renderContent = () => {
    if (dataLoading && !profile) {
      return (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] p-10 text-center text-sm text-slate-600 dark:text-[#9aa0ab]">
          {t.shell.loadingWorkspace}
        </div>
      );
    }
    switch (activeTab) {
      case 'assistant':
        return <AssistantView />;
      case 'dashboard':
        return <DashboardView />;
      case 'sales':
        return <SalesView />;
      case 'purchases':
        return <PurchasesView />;
      case 'inventory':
        return <InventoryView />;
      case 'customers':
        return <CustomersUdhaarView />;
      case 'reports':
        return <ReportsView />;
      case 'profile':
        return <UserProfileView />;
      case 'transactions':
        return <TransactionHistoryView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  const primaryMobileTabs: NavTab[] = ['assistant', 'dashboard', 'inventory', 'customers'];
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-[#fafafb] dark:bg-[#121316] text-[#17191c] dark:text-[#f5f5f6] transition-colors duration-300 flex flex-col md:flex-row">
      {/* Desktop / Tablet Navigation Sidebar */}
      <aside
        aria-label="Workspace navigation"
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 dark:border-white/10 bg-white dark:bg-[#191b1f] transition-[width,background-color] duration-200 ${
          sidebarCollapsed ? 'md:w-20' : 'md:w-64'
        }`}
      >
        <div className="flex h-14 items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="DukaanDost AI" className="h-8 w-8 rounded-lg shrink-0" />
            {!sidebarCollapsed && (
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-[#f5f5f6] whitespace-nowrap truncate">
                DukaanDost AI
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-700 cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {(['operations', 'records', 'system'] as const).map((group) => {
            const groupItems = NAV_ITEMS.filter((item) => item.group === group);
            const groupTitle = t.shell.groupTitles[group];
            return (
              <div key={group} className="space-y-1">
                {!sidebarCollapsed && (
                  <p className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                    {groupTitle}
                  </p>
                )}
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const quietCount = getQuietCount(item.id);
                  const navLabel = t.shell.navLabels[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      title={sidebarCollapsed ? navLabel : undefined}
                      onClick={() => selectTab(item.id)}
                      className={`relative w-full flex items-center ${
                        sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                      } gap-2.5 rounded-xl py-2.5 text-sm transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-700 cursor-pointer ${
                        active
                          ? 'text-emerald-900 dark:text-emerald-300 font-semibold'
                          : 'text-slate-600 dark:text-[#9aa0ab] hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-[#f5f5f6] font-medium'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktop-nav-active"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-500/30"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-3 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? 'text-emerald-800 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-[#777b86]'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{navLabel}</span>}
                      </span>
                      {!sidebarCollapsed && quietCount && (
                        <span className="relative z-10 text-xs font-medium text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                          {quietCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-white/10 p-4">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => selectTab('settings')}
              title={profile?.shopName || 'Shop Settings'}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-[#e5e5e7] hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
            >
              {(profile?.shopName || 'DD').slice(0, 2).toUpperCase()}
            </button>
          ) : (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-[#f5f5f6] truncate">
                {profile?.shopName || 'Kiryana Store'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9aa0ab] truncate tabular-nums">
                {profile?.city || 'Pakistan'} · {getPakistanDateKey()}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-[padding-left] duration-200 ${
          sidebarCollapsed ? 'md:pl-20' : 'md:pl-64'
        }`}
      >
        <OfflineBanner />

        {/* Compact Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-6 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#191b1f]/95 backdrop-blur-sm px-4 sm:px-6 transition-colors duration-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="DukaanDost AI"
              className="h-7 w-7 rounded-lg md:hidden shrink-0"
            />
            <div className="flex items-center gap-2 min-w-0 text-sm">
              <span className="hidden sm:inline text-slate-400 dark:text-[#9aa0ab] truncate max-w-[180px]">
                {profile?.shopName || 'DukaanDost'}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-white/20" aria-hidden="true">
                /
              </span>
              <h2 className="font-semibold text-slate-900 dark:text-[#f5f5f6] truncate">
                {currentNav ? t.shell.navLabels[currentNav.id] : ''}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:inline-flex">
              <LanguageSwitcher
                lang={lang}
                onChange={handleWorkspaceLanguageChange}
                layoutPrefix="shell-lang"
              />
            </div>
            <NotificationCenter />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#121316] text-slate-700 dark:text-[#f5f5f6] hover:bg-slate-100 dark:hover:bg-[#24272d] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <PWAInstallButton />
            {activeTab !== 'assistant' && (
              <button
                type="button"
                onClick={() => selectTab('assistant')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-4 py-2 text-xs font-medium text-white dark:text-[#17191c] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bot className="h-3.5 w-3.5" />
                {t.shell.askAgent}
              </button>
            )}
          </div>
        </header>

        <main dir={dir} className="flex-1 p-4 sm:p-6 pb-24 md:pb-6 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 h-16 border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#191b1f]/95 backdrop-blur-md"
      >
        {primaryMobileTabs.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => selectTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-emerald-700 cursor-pointer ${
                active
                  ? 'text-emerald-800 dark:text-emerald-400 font-semibold'
                  : 'text-slate-500 dark:text-[#9aa0ab]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-0.5 truncate max-w-full px-1">
                {t.shell.shortLabels[item.id]}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          aria-expanded={mobileMoreOpen}
          className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-emerald-700 cursor-pointer ${
            !primaryMobileTabs.includes(activeTab)
              ? 'text-emerald-800 dark:text-emerald-400 font-semibold'
              : 'text-slate-500 dark:text-[#9aa0ab]'
          }`}
        >
          <Menu className="h-5 w-5" />
          <span className="mt-0.5">More</span>
        </button>
      </nav>

      {/* Mobile "More" Drawer */}
      <AnimatePresence>
        {mobileMoreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setMobileMoreOpen(false)}
            className="md:hidden fixed inset-0 z-50 flex items-end bg-slate-900/40 backdrop-blur-xs"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={t.shell.allScreens}
              className="w-full rounded-t-3xl bg-white dark:bg-[#191b1f] p-5 space-y-3 shadow-xl"
            >
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200 dark:bg-white/15" />
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-white/10">
                <span className="text-sm font-semibold text-slate-900 dark:text-[#f5f5f6]">
                  {t.shell.allScreens}
                </span>
                <div className="flex items-center gap-2">
                  <LanguageSwitcher
                    lang={lang}
                    onChange={handleWorkspaceLanguageChange}
                    layoutPrefix="mobile-shell-lang"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(false)}
                    aria-label="Close menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => selectTab(item.id)}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium cursor-pointer min-h-[44px] transition-colors ${
                        active
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 dark:border-white/12 bg-white dark:bg-[#121316] text-slate-700 dark:text-[#e5e5e7]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.shell.navLabels[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
