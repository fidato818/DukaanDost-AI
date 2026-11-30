import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
} from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  LogOut,
  Mail,
  Menu,
  Mic,
  PackageCheck,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  Volume2,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { initializeShopAndSeedIfEmpty } from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setAuthUser, setDataLoading } from '../store/slices/authSlice';
import { PWAInstallButton } from './PWAInstallButton';

type AuthMode = 'signin' | 'signup' | 'reset';
type PreviewScenarioId = 'sale' | 'invoice' | 'udhaar';

interface PreviewScenario {
  id: PreviewScenarioId;
  tabLabel: string;
  inputType: string;
  command: string;
  routedIntent: string;
  toolName: string;
  cardTitle: string;
  cardSummary: string;
  committedSummary: string;
  metrics: Array<{ label: string; value: string }>;
}

const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    id: 'sale',
    tabLabel: 'Voice Sale',
    inputType: 'Roman Urdu Voice',
    command: '"Aj 5 kilo cheeni aur 2 pack Tapal chai sale hui hai, stock update karo."',
    routedIntent: 'Routed: Sales & Inventory',
    toolName: 'create_sale()',
    cardTitle: 'Sale Confirmation · Cash Counter',
    cardSummary: 'Deducts 5 kg Sugar + 2 packs Tapal Danedar and issues receipt.',
    committedSummary: 'Receipt #RCP-409 saved · 5 kg Sugar & 2 packs Tea deducted.',
    metrics: [
      { label: 'Total Bill', value: 'Rs 1,680' },
      { label: 'Est. Profit', value: 'Rs 245' },
      { label: 'Stock Sync', value: 'Atomic' },
    ],
  },
  {
    id: 'invoice',
    tabLabel: 'Invoice OCR',
    inputType: 'Supplier Bill Photo',
    command: '"Is wholesale distributor bill ko scan karke inventory restock kar do."',
    routedIntent: 'Routed: Purchases & Vision',
    toolName: 'record_purchase()',
    cardTitle: 'Purchase Restock · Bismillah Traders',
    cardSummary: 'Extracts 4 line items, verifies wholesale rates, updates cost price.',
    committedSummary: 'Purchase #PUR-214 saved · 4 items restocked in catalog.',
    metrics: [
      { label: 'Line Items', value: '4 Matched' },
      { label: 'Invoice Total', value: 'Rs 18,450' },
      { label: 'Approval', value: '1-Tap Confirm' },
    ],
  },
  {
    id: 'udhaar',
    tabLabel: 'Udhaar Khata',
    inputType: 'Urdu / Roman Urdu',
    command: '"Ali Raza ne 2,000 rupay purana udhaar wapas kiya hai."',
    routedIntent: 'Routed: Udhaar Ledger',
    toolName: 'record_credit_repayment()',
    cardTitle: 'Udhaar Repayment · Ali Raza',
    cardSummary: 'Credits Rs 2,000 toward balance and writes immutable ledger entry.',
    committedSummary: 'Ledger #UDH-881 saved · Ali Raza balance updated to Rs 1,250.',
    metrics: [
      { label: 'Received', value: 'Rs 2,000' },
      { label: 'New Balance', value: 'Rs 1,250' },
      { label: 'Ledger Sync', value: 'Verified' },
    ],
  },
];

const NAV_LINKS = [
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Kiryana Impact', href: '#impact' },
  { label: 'Sign In', href: '#auth-card' },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Speak or Snap at the Counter',
    description:
      'Record a quick voice note in Urdu, Roman Urdu, or English — or take a photo of a handwritten or printed supplier bill.',
    icon: Mic,
  },
  {
    step: '02',
    title: 'Intent Router & Tool Planning',
    description:
      'DukaanDost AI classifies sales, stock, or udhaar intent, checks live shop catalog prices, and runs validation tools.',
    icon: Cpu,
  },
  {
    step: '03',
    title: '1-Tap Confirm to Cloud Firestore',
    description:
      'Review a clear PKR confirmation card before anything saves. One tap executes an atomic transaction in your isolated shop.',
    icon: FileCheck2,
  },
];

const IMPACT_POINTS = [
  {
    title: 'PKR-Native Accounting',
    detail:
      'All prices, margins, receipts, and daily closings are formatted in PKR on Asia/Karachi (PKT) dates.',
    icon: Wallet,
  },
  {
    title: 'Offline-Ready IndexedDB',
    detail:
      'Browse products, stock levels, and customer khata balances even when shop internet drops mid-day.',
    icon: WifiOff,
  },
  {
    title: 'Strict Shop UID Isolation',
    detail:
      'Verified Firebase Authentication ensures your store data is strictly readable and writable only by you.',
    icon: Lock,
  },
  {
    title: 'Spoken Roman Urdu Replies',
    detail:
      'Busy at the counter? Tap Listen to hear concise spoken confirmations of totals and remaining udhaar.',
    icon: Volume2,
  },
];

const WAVE_BAR_HEIGHTS = [0.45, 0.9, 0.65, 1, 0.55, 0.85, 0.4, 0.75];

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const fallback =
    err instanceof Error ? err.message : 'Authentication failed. Please try again.';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please double-check your credentials or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please switch to Sign In.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can enable it there or continue with Google below.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Check your internet connection and retry.';
    default:
      return fallback;
  }
}

export const AuthGate: React.FC = () => {
  const dispatch = useAppDispatch();
  const { uid, userEmail, emailVerified } = useAppSelector((s) => s.auth);

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [city, setCity] = useState('Lahore');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeScenarioId, setActiveScenarioId] = useState<PreviewScenarioId>('sale');
  const [previewConfirmed, setPreviewConfirmed] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const awaitingVerification = Boolean(uid && !emailVerified);
  const activeScenario =
    PREVIEW_SCENARIOS.find((s) => s.id === activeScenarioId) || PREVIEW_SCENARIOS[0];

  const scrollToAuth = (targetMode?: AuthMode) => {
    if (targetMode) {
      setMode(targetMode);
      setError(null);
      setNotice(null);
    }
    setMobileNavOpen(false);
    const el = document.getElementById('auth-card');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSelectScenario = (id: PreviewScenarioId) => {
    setActiveScenarioId(id);
    setPreviewConfirmed(false);
  };

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setNotice(
          `Password reset link sent to ${trimmedEmail}. Check your inbox and return here to sign in.`
        );
        setMode('signin');
      } catch (err) {
        setError(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (!cred.user.emailVerified) {
          setNotice(
            'Please verify your email address before opening your shop ledger.'
          );
        }
      } else {
        const cleanShop = shopName.trim().slice(0, 80);
        const cleanOwner = ownerName.trim().slice(0, 80);
        const cleanCity = (city.trim() || 'Lahore').slice(0, 50);

        if (!cleanShop) {
          setError('Please enter your shop name (e.g. Al-Madina Kiryana Store).');
          setSubmitting(false);
          return;
        }

        const cred = await createUserWithEmailAndPassword(
          auth,
          trimmedEmail,
          password
        );

        const displayName = cleanOwner || cleanShop;
        try {
          await updateProfile(cred.user, { displayName });
        } catch {
          // Non-fatal if displayName update fails
        }

        try {
          localStorage.setItem(
            `dukaandost_onboarding_${cred.user.uid}`,
            JSON.stringify({
              shopName: cleanShop,
              ownerName: cleanOwner || cleanShop,
              city: cleanCity,
            })
          );
        } catch {
          // Ignore storage unavailability
        }

        try {
          await sendEmailVerification(cred.user);
          setNotice(
            `Verification link sent to ${trimmedEmail}. Verify your email, then click "I've Verified" to open ${cleanShop}.`
          );
        } catch {
          setNotice(
            'Account created. Please verify your email address before opening your shop.'
          );
        }
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    const current = auth.currentUser;
    if (!current) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await current.reload();
      await current.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed && refreshed.emailVerified) {
        dispatch(setDataLoading(true));
        let onboardingMeta:
          | { shopName?: string; ownerName?: string; city?: string }
          | undefined;
        try {
          const raw = localStorage.getItem(
            `dukaandost_onboarding_${refreshed.uid}`
          );
          if (raw) {
            onboardingMeta = JSON.parse(raw) as {
              shopName?: string;
              ownerName?: string;
              city?: string;
            };
          }
        } catch {
          // Ignore malformed cache
        }

        await initializeShopAndSeedIfEmpty(
          refreshed.uid,
          refreshed.displayName || '',
          refreshed.email || '',
          onboardingMeta
        );

        try {
          localStorage.removeItem(`dukaandost_onboarding_${refreshed.uid}`);
        } catch {
          // Ignore cleanup error
        }

        dispatch(
          setAuthUser({
            uid: refreshed.uid,
            email: refreshed.email,
            photoUrl: refreshed.photoURL,
            emailVerified: true,
          })
        );
      } else {
        setError(
          'Your email is not marked verified yet. Please click the verification link in your inbox (check spam if needed), then try again.'
        );
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      dispatch(setDataLoading(false));
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const current = auth.currentUser;
    if (!current) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await sendEmailVerification(current);
      setNotice(`Fresh verification email sent to ${current.email || 'your inbox'}.`);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutPending = async () => {
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await signOut(auth);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Header + Scroll Progress Line */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <motion.a
            href="#top"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-700 rounded-lg"
          >
            <img
              src="/icon.svg"
              alt="DukaanDost AI"
              className="h-8 w-8 rounded-lg shrink-0"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              DukaanDost AI
            </span>
          </motion.a>

          {/* Zone 2: Center Single-Line Navigation Links */}
          <nav
            aria-label="Landing page navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="group relative py-1 text-sm font-medium text-slate-600 hover:text-emerald-800 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {item.label}
                <span className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-emerald-700 transition-transform duration-200 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>

          {/* Zone 3: Primary Action + Install + Mobile Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            {!awaitingVerification && (
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => scrollToAuth('signup')}
                className="group inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-900 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Your Shop
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </motion.button>
            )}
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Scroll Progress Indicator */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="h-[2px] w-full origin-left bg-emerald-700"
        />

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2"
            >
              <nav className="flex flex-col space-y-1">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-800"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => scrollToAuth('signin')}
                  className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
                >
                  Shopkeeper Sign In
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Proposition + Integrated Shop Sign-In */}
        <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_rgba(6,95,70,0.07),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(16,185,129,0.05),_transparent_55%)]">
          <div className="mx-auto max-w-6xl px-4 pt-8 pb-14 sm:px-6 lg:pt-12 lg:pb-16">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
              {/* Left Column: Proposition + Interactive Auth Card */}
              <motion.div
                id="auth-card"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6"
              >
                <AnimatePresence mode="wait">
                  {awaitingVerification ? (
                    <motion.div
                      key="verification-gate"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="my-auto space-y-5"
                    >
                      <div>
                        <p className="text-xs font-medium text-emerald-800">
                          Shop Account Created · Email Verification Required
                        </p>
                        <h1
                          className="mt-2 font-bold tracking-tight text-slate-900"
                          style={{
                            fontSize: 'clamp(1.75rem, 3vw, 2.35rem)',
                            textWrap: 'balance',
                          }}
                        >
                          Apna email verify karein
                        </h1>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                          To protect your shop-isolated ledger in Cloud Firestore, we
                          sent a verification link to{' '}
                          <span className="font-semibold text-slate-900">
                            {userEmail || 'your email'}
                          </span>
                          . Open the link in your inbox, then tap the button below to
                          enter your shop.
                        </p>
                      </div>

                      {error && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                          {error}
                        </div>
                      )}

                      {notice && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                          {notice}
                        </div>
                      )}

                      <div className="flex flex-col gap-3 pt-2">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={handleCheckVerification}
                          disabled={submitting}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {submitting
                            ? 'Checking Verification...'
                            : "I've Verified — Open My Shop"}
                        </motion.button>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={handleResendVerification}
                            disabled={submitting}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Resend Email
                          </button>
                          <button
                            type="button"
                            onClick={handleSignOutPending}
                            disabled={submitting}
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            <LogOut className="h-4 w-4" />
                            Switch Account
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="auth-form"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <p className="text-xs font-semibold tracking-wide text-emerald-800">
                        Pakistani Kiryana Operations · Urdu, Roman Urdu &amp; English
                      </p>
                      <h1
                        className="mt-2.5 font-bold tracking-tight text-slate-900 leading-[1.12]"
                        style={{
                          fontSize: 'clamp(1.95rem, 3.4vw, 2.75rem)',
                          textWrap: 'balance',
                        }}
                      >
                        Apni dukan ka hisaab bol kar chalayein
                      </h1>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        DukaanDost AI turns voice notes and wholesale invoice photos into
                        verified sales, stock updates, and customer udhaar entries —
                        isolated to your shop account.
                      </p>

                      {/* Animated Auth Mode Switcher */}
                      <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                        {(
                          [
                            { id: 'signin', label: 'Sign In' },
                            { id: 'signup', label: 'Create Shop Account' },
                          ] as const
                        ).map((tab) => {
                          const active = mode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => {
                                setMode(tab.id);
                                setError(null);
                                setNotice(null);
                              }}
                              className={`relative rounded-lg px-3 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'text-slate-900'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="auth-mode-pill"
                                  transition={{
                                    type: 'spring',
                                    stiffness: 420,
                                    damping: 32,
                                  }}
                                  className="absolute inset-0 rounded-lg bg-white shadow-xs"
                                />
                              )}
                              <span className="relative z-10">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence>
                        {error && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-800"
                          >
                            {error}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <AnimatePresence>
                        {notice && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-900"
                          >
                            {notice}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Email & Password Form */}
                      <form onSubmit={handleEmailAuthSubmit} className="mt-4 space-y-3.5">
                        <AnimatePresence initial={false}>
                          {mode === 'signup' && (
                            <motion.div
                              key="signup-fields"
                              initial={{ opacity: 0, y: -6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.18 }}
                              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                            >
                              <label className="block">
                                <span className="text-xs font-medium text-slate-700">
                                  Shop Name
                                </span>
                                <input
                                  type="text"
                                  required
                                  maxLength={80}
                                  value={shopName}
                                  onChange={(e) => setShopName(e.target.value)}
                                  placeholder="Al-Madina Kiryana Store"
                                  className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none transition-colors"
                                />
                              </label>
                              <label className="block">
                                <span className="text-xs font-medium text-slate-700">
                                  Owner Name &amp; City
                                </span>
                                <div className="mt-1 grid grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    maxLength={80}
                                    value={ownerName}
                                    onChange={(e) => setOwnerName(e.target.value)}
                                    placeholder="Haji Tariq"
                                    aria-label="Owner Name"
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none transition-colors"
                                  />
                                  <input
                                    type="text"
                                    maxLength={50}
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="Lahore"
                                    aria-label="City"
                                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none transition-colors"
                                  />
                                </div>
                              </label>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <label className="block">
                          <span className="text-xs font-medium text-slate-700">
                            Email Address
                          </span>
                          <div className="relative mt-1">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              type="email"
                              required
                              autoComplete="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="owner@dukaandost.pk"
                              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none transition-colors"
                            />
                          </div>
                        </label>

                        {mode !== 'reset' && (
                          <label className="block">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-slate-700">
                                Password
                              </span>
                              {mode === 'signin' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMode('reset');
                                    setError(null);
                                    setNotice(null);
                                  }}
                                  className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
                                >
                                  Forgot password?
                                </button>
                              )}
                            </div>
                            <div className="relative mt-1">
                              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                              <input
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                autoComplete={
                                  mode === 'signup' ? 'new-password' : 'current-password'
                                }
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Minimum 6 characters"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none transition-colors"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={
                                  showPassword ? 'Hide password' : 'Show password'
                                }
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </label>
                        )}

                        <motion.button
                          type="submit"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.985 }}
                          disabled={submitting}
                          className="group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 transition-colors duration-150 cursor-pointer"
                        >
                          <Store className="h-4 w-4" />
                          {submitting
                            ? 'Please wait...'
                            : mode === 'signin'
                            ? 'Sign In with Email'
                            : mode === 'signup'
                            ? 'Create Shop Account'
                            : 'Send Password Reset Link'}
                          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                        </motion.button>

                        {mode === 'reset' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode('signin');
                              setError(null);
                              setNotice(null);
                            }}
                            className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Back to Email Sign In
                          </button>
                        )}
                      </form>

                      <div className="my-4 flex items-center gap-3">
                        <div className="h-px flex-1 bg-slate-200" />
                        <span className="text-xs text-slate-400">or</span>
                        <div className="h-px flex-1 bg-slate-200" />
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={handleGoogleSignIn}
                        disabled={submitting}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors duration-150 cursor-pointer"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="h-4 w-4 shrink-0"
                        >
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                          />
                        </svg>
                        Continue with Google
                      </motion.button>

                      <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3">
                        <div className="flex items-start gap-2">
                          <Mic className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                          <p className="text-xs text-slate-600">
                            Voice commands in Urdu &amp; Roman Urdu
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <Receipt className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                          <p className="text-xs text-slate-600">
                            Supplier bill photo extraction
                          </p>
                        </div>
                        <div className="flex items-start gap-2">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                          <p className="text-xs text-slate-600">
                            Per-shop Firestore data isolation
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Right Column: Kiryana Visual + Interactive Agent Simulation */}
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col rounded-2xl border border-slate-200 bg-slate-900 overflow-hidden lg:col-span-6"
              >
                <div className="relative flex-1 min-h-[280px] sm:min-h-[340px] overflow-hidden">
                  <motion.img
                    initial={{ scale: 1.04 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    src="/src/assets/images/dukaan_hero_shopkeeper_1796026519473.jpg"
                    alt="Pakistani kiryana store counter with organized grocery shelves"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/20" />

                  <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/80 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-xs font-medium text-emerald-300">
                      <Bot className="h-3.5 w-3.5" />
                      DukaanDost Agent Interactive Preview
                    </div>

                    {/* Animated Voice Equalizer / Scan Indicator */}
                    {activeScenarioId === 'invoice' ? (
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/80 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200">
                        <Camera className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Bill Vision Active</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/80 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200">
                        <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                          {WAVE_BAR_HEIGHTS.map((ratio, idx) => (
                            <motion.span
                              key={idx}
                              animate={{
                                scaleY: [0.35, ratio, 0.45, ratio * 0.85],
                              }}
                              transition={{
                                duration: 1.1 + idx * 0.08,
                                repeat: Infinity,
                                ease: 'easeInOut',
                              }}
                              className="h-3 w-0.5 origin-bottom rounded-full bg-emerald-400"
                            />
                          ))}
                        </span>
                        <span className="tabular-nums">PKR · PKT</span>
                      </div>
                    )}
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white">
                    <p className="text-xs font-medium text-emerald-300">
                      Click a scenario to inspect agent tool planning
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {PREVIEW_SCENARIOS.map((sc) => {
                        const active = sc.id === activeScenarioId;
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => handleSelectScenario(sc.id)}
                            className={`relative rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                              active
                                ? 'text-slate-950'
                                : 'bg-white/10 text-slate-200 hover:bg-white/20'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="preview-scenario-pill"
                                transition={{
                                  type: 'spring',
                                  stiffness: 420,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-lg bg-emerald-400"
                              />
                            )}
                            <span className="relative z-10">{sc.tabLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Interactive Agent Card Preview */}
                <div className="border-t border-slate-800 bg-slate-950 p-5 sm:p-6 text-slate-100">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeScenario.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                            <Sparkles className="h-3.5 w-3.5" />
                            {activeScenario.inputType}
                          </span>
                          <span>{activeScenario.routedIntent}</span>
                        </div>
                        <p className="text-sm sm:text-base font-semibold text-white leading-snug">
                          {activeScenario.command}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-900/95 p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-[11px] text-emerald-400">
                              {activeScenario.toolName} ·{' '}
                              {previewConfirmed
                                ? 'Committed to Firestore'
                                : 'Awaiting Shopkeeper Confirm'}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-white truncate">
                              {activeScenario.cardTitle}
                            </p>
                          </div>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setPreviewConfirmed((prev) => !prev)}
                            className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                              previewConfirmed
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-emerald-600 text-white hover:bg-emerald-500'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {previewConfirmed ? 'Saved' : 'Preview Confirm'}
                          </motion.button>
                        </div>

                        <AnimatePresence mode="wait">
                          <motion.p
                            key={previewConfirmed ? 'saved' : 'pending'}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.16 }}
                            className={`text-xs leading-relaxed ${
                              previewConfirmed ? 'text-emerald-300' : 'text-slate-300'
                            }`}
                          >
                            {previewConfirmed
                              ? activeScenario.committedSummary
                              : activeScenario.cardSummary}
                          </motion.p>
                        </AnimatePresence>

                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                          {activeScenario.metrics.map((m) => (
                            <div key={m.label}>
                              <p className="text-[11px] text-slate-400">{m.label}</p>
                              <p className="mt-0.5 text-xs font-semibold text-white tabular-nums">
                                {m.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Section 2: Capabilities Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-slate-200 bg-white py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.38 }}
              className="max-w-2xl"
            >
              <p className="text-xs font-semibold tracking-wide text-emerald-800">
                Core Store Capabilities
              </p>
              <h2
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Built specifically for daily Pakistani kiryana workflows
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                No spreadsheets or complex POS menus. Speak or snap what happened at the
                counter and let DukaanDost AI reconcile stock, bills, and udhaar.
              </p>
            </motion.div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Bento Card 01 (Featured Dark Emerald Wide Card) */}
              <motion.article
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38 }}
                whileHover={{ y: -4 }}
                className="group md:col-span-2 rounded-2xl border border-emerald-900 bg-emerald-950 text-white p-6 sm:p-7 flex flex-col justify-between transition-shadow hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-emerald-300">
                      01.
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-emerald-100 transition-transform duration-200 group-hover:scale-105">
                      <Mic className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-white">
                    Voice-First Urdu, Roman Urdu &amp; English Counter Assistant
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-emerald-100/85 max-w-xl">
                    Speak naturally while serving customers — &ldquo;2 kilo basmati chawal
                    aur ek Dalda 1L cash par bech do&rdquo;. DukaanDost transcribes mixed
                    Urdu/English speech, matches product aliases, calculates estimated
                    margin, and speaks back concise confirmations.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-emerald-800/80 pt-5 sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                    <Mic className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Auto-transcribe speech</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                    <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Spoken PKR readout</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                    <PackageCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Alias-aware matching</span>
                  </div>
                </div>
              </motion.article>

              {/* Bento Card 02 (Invoice Visual + Animated Scan Beam) */}
              <motion.article
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: 0.06 }}
                whileHover={{ y: -4 }}
                className="group rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-colors hover:border-emerald-700/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-emerald-800">
                      02.
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 transition-transform duration-200 group-hover:scale-105">
                      <Camera className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    Wholesale Invoice Photo OCR
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Photograph paper distributor bills to extract supplier names, item
                    quantities, and updated unit costs before restocking inventory.
                  </p>
                </div>
                <div className="relative mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src="/src/assets/images/sample_wholesale_invoice_1796026520869.jpg"
                    alt="Sample wholesale supplier bill scanned by DukaanDost AI"
                    referrerPolicy="no-referrer"
                    className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: ['0%', '380%', '0%'] }}
                    transition={{
                      duration: 3.4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-emerald-500/80 shadow-[0_0_10px_rgba(16,185,129,0.85)]"
                  />
                </div>
              </motion.article>

              {/* Bento Card 03 */}
              <motion.article
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: 0.08 }}
                whileHover={{ y: -4 }}
                className="group rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-colors hover:border-emerald-700/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-emerald-800">
                      03.
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 transition-transform duration-200 group-hover:scale-105">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    Customer Udhaar Khata
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Record credit sales, partial wapsi payments, and overdue follow-ups
                    with running balances tied to every receipt.
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-700">
                  <Wallet className="h-4 w-4 text-emerald-800 shrink-0" />
                  <span>Full &amp; partial repayment tracking</span>
                </div>
              </motion.article>

              {/* Bento Card 04 (Wide) */}
              <motion.article
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: 0.12 }}
                whileHover={{ y: -4 }}
                className="group md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-7 flex flex-col justify-between transition-colors hover:border-emerald-700/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-emerald-800">
                      04.
                    </span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-white transition-transform duration-200 group-hover:scale-105">
                      <BarChart3 className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    End-of-Day Closing, Reorder Alerts &amp; Auditable Ledger
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-xl">
                    Close your register in seconds with cash vs. udhaar sales totals,
                    repayments collected, gross profit estimates, low-stock reorder lists,
                    and an immutable Cloud Firestore audit log for every committed action.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-5 sm:grid-cols-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <Database className="h-4 w-4 text-emerald-800 shrink-0" />
                    <span>Atomic Firestore writes</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <Receipt className="h-4 w-4 text-emerald-800 shrink-0" />
                    <span>PKT daily closing snapshots</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <ShieldCheck className="h-4 w-4 text-emerald-800 shrink-0" />
                    <span>Zero unapproved edits</span>
                  </div>
                </div>
              </motion.article>
            </div>
          </div>
        </section>

        {/* Section 3: How It Works + Kiryana Impact Proof */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.35 }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
          >
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-800">
                Agent Execution Flow
              </p>
              <h2
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                From spoken command to verified database entry in three steps
              </h2>
            </div>
            <motion.button
              type="button"
              whileHover={{ x: 2 }}
              onClick={() => scrollToAuth('signin')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950 self-start sm:self-auto cursor-pointer"
            >
              Try in your own shop
              <ArrowUpRight className="h-4 w-4" />
            </motion.button>
          </motion.div>

          <div className="relative mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.36, delay: idx * 0.09 }}
                  whileHover={{ y: -4 }}
                  className="group relative rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-colors hover:border-emerald-700/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-emerald-800">
                        Step {item.step}
                      </span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 transition-transform duration-200 group-hover:scale-105">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Local Retail Impact & Safeguards */}
          <motion.div
            id="impact"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4 }}
            className="mt-12 grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center"
          >
            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-5 items-start">
              <img
                src="/src/assets/images/shopkeeper_avatar_1796026520617.jpg"
                alt="Neighbourhood kiryana store owner portrait"
                referrerPolicy="no-referrer"
                className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
              <div>
                <p className="text-xs font-semibold tracking-wide text-emerald-800">
                  Designed for Real Shopkeepers
                </p>
                <h3 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
                  Safe human-in-the-loop bookkeeping, zero silent mistakes
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Every mutating operation — sale, wholesale restock, or udhaar update —
                  pauses for a transparent confirmation card before writing to Cloud
                  Firestore.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {IMPACT_POINTS.map((pt, idx) => {
                const Icon = pt.icon;
                return (
                  <motion.div
                    key={pt.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.06 }}
                    whileHover={{ y: -2 }}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-emerald-700/35"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-emerald-800 shrink-0" />
                      <h4 className="text-sm font-semibold text-slate-900">
                        {pt.title}
                      </h4>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {pt.detail}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Closing Conversion Callout */}
          {!awaitingVerification && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4 }}
              className="mt-12 rounded-2xl bg-emerald-950 px-6 py-9 sm:px-10 sm:py-10 text-white flex flex-col gap-6 md:flex-row md:items-center md:justify-between"
            >
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wide text-emerald-300">
                  Ready in 30 Seconds · Free Starter Catalog Included
                </p>
                <h2
                  className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Apni dukan ka digital munshi aaj hi shuru karein
                </h2>
                <p className="mt-2 text-sm text-emerald-100/85">
                  Sign in with Google or create a verified shop account to test live
                  voice sales, udhaar tracking, and wholesale bill OCR.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => scrollToAuth('signup')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
                >
                  <Store className="h-4 w-4" />
                  Create Shop Account
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleGoogleSignIn}
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-900/70 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 transition-colors cursor-pointer"
                >
                  Google Sign In
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </div>
            </motion.div>
          )}
        </section>
      </main>

      {/* Quiet Multi-Column Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icon.svg"
                  alt="DukaanDost AI"
                  className="h-8 w-8 rounded-lg"
                />
                <span className="text-base font-bold tracking-tight text-slate-900">
                  DukaanDost AI
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 max-w-sm">
                Voice-first multimodal business operations agent for Pakistani kiryana
                stores — built for fast counter sales, udhaar khata, and stock control.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => scrollToAuth('signin')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Back to Shop Sign In
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-800" />
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </p>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#capabilities" className="hover:text-emerald-800 transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-emerald-800 transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#impact" className="hover:text-emerald-800 transition-colors">
                    Kiryana Impact
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToAuth('signup')}
                    className="hover:text-emerald-800 transition-colors cursor-pointer"
                  >
                    Create Shop Account
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Store Standards
              </p>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>Currency &amp; Time: PKR · Asia/Karachi (PKT)</li>
                <li>Languages: Urdu · Roman Urdu · English</li>
                <li>Storage: Per-Shop UID Cloud Firestore Isolation</li>
                <li>PWA Ready: Offline IndexedDB Cache</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 DukaanDost AI. Built for Pakistani kiryana &amp; neighbourhood retailers.</p>
            <p>Shop-isolated operations · Powered by Google Gemini &amp; Firebase</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
