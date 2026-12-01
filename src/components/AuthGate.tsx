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
  ArrowUp,
  AtSign,
  Bot,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Info,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { TRANSLATIONS } from '../i18n/translations';
import { auth, googleProvider } from '../lib/firebase';
import { initializeShopAndSeedIfEmpty } from '../services/firestoreService';
import { useAppDispatch, useAppSelector } from '../store';
import { setAuthUser, setDataLoading } from '../store/slices/authSlice';
import type { LanguagePreference } from '../types/domain';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

type AuthMode = 'signin' | 'signup' | 'reset';

const HERO_INVENTORY_ROWS: Record<
  LanguagePreference,
  Array<{ item: string; stock: string; price: string }>
> = {
  english: [
    { item: 'White Sugar (Cheeni)', stock: '42 kg', price: 'Rs 150/kg' },
    { item: 'Super Basmati Rice', stock: '28 kg', price: 'Rs 340/kg' },
    { item: 'Dalda Cooking Oil', stock: '18 L', price: 'Rs 560/L' },
    { item: 'Tapal Danedar 190g', stock: '6 pack', price: 'Rs 465' },
    { item: 'Chakki Atta 10kg', stock: '14 bag', price: 'Rs 1,420' },
  ],
  roman_urdu: [
    { item: 'Safaid Cheeni', stock: '42 kg', price: 'Rs 150/kg' },
    { item: 'Super Basmati Chawal', stock: '28 kg', price: 'Rs 340/kg' },
    { item: 'Dalda Cooking Oil', stock: '18 L', price: 'Rs 560/L' },
    { item: 'Tapal Danedar 190g', stock: '6 pack', price: 'Rs 465' },
    { item: 'Chakki Atta 10kg', stock: '14 bag', price: 'Rs 1,420' },
  ],
  urdu: [
    { item: 'سفید چینی', stock: '42 کلو', price: 'Rs 150/kg' },
    { item: 'سپُر باسمتی چاول', stock: '28 کلو', price: 'Rs 340/kg' },
    { item: 'ڈالڈا کوکنگ آئل', stock: '18 لیٹر', price: 'Rs 560/L' },
    { item: 'ٹپال دانے دار 190g', stock: '6 پیک', price: 'Rs 465' },
    { item: 'چکی آٹا 10 کلو', stock: '14 تھیلے', price: 'Rs 1,420' },
  ],
};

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
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, dir } = useLanguage();
  const t = TRANSLATIONS[lang];
  const navLinks = [
    { label: t.nav.product, href: '#hero-collage' },
    { label: t.nav.capabilities, href: '#capabilities' },
    { label: t.nav.workflow, href: '#how-it-works' },
    { label: t.nav.signIn, href: '#auth-card' },
  ];
  const composerSamples = t.hero.samples;
  const heroInventoryRows = HERO_INVENTORY_ROWS[lang];

  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [city, setCity] = useState('Lahore');
  const [activeAgentTab, setActiveAgentTab] = useState<'sales' | 'inventory' | 'udhaar' | 'ocr'>('sales');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [composerText, setComposerText] = useState('');
  const [activeSampleIdx, setActiveSampleIdx] = useState<number>(0);
  const [composerResultVisible, setComposerResultVisible] = useState<boolean>(true);

  const { scrollYProgress } = useScroll();
  const scrollScaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  const awaitingVerification = Boolean(uid && !emailVerified);
  const activeSample = composerSamples[activeSampleIdx] || composerSamples[0];

  const scrollToSection = (id: string, targetMode?: AuthMode) => {
    if (targetMode) {
      setMode(targetMode);
      setError(null);
      setNotice(null);
    }
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = composerText.trim().toLowerCase();
    if (!q) {
      setActiveSampleIdx((prev) => (prev + 1) % composerSamples.length);
      setComposerResultVisible(true);
      return;
    }
    if (q.includes('udhaar') || q.includes('ali') || q.includes('wapas') || q.includes('credit') || q.includes('ادھار')) {
      setActiveSampleIdx(1);
    } else if (q.includes('bill') || q.includes('invoice') || q.includes('scan') || q.includes('purchase') || q.includes('بل')) {
      setActiveSampleIdx(2);
    } else {
      setActiveSampleIdx(0);
    }
    setComposerResultVisible(true);
  };

  const handleCycleComposerSample = () => {
    const nextIdx = (activeSampleIdx + 1) % composerSamples.length;
    setActiveSampleIdx(nextIdx);
    setComposerText(composerSamples[nextIdx].prompt);
    setComposerResultVisible(true);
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
          // Non-fatal
        }

        try {
          localStorage.setItem(
            `dukaandost_onboarding_${cred.user.uid}`,
            JSON.stringify({
              shopName: cleanShop,
              ownerName: cleanOwner || cleanShop,
              city: cleanCity,
              languagePreference: lang,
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
          | {
              shopName?: string;
              ownerName?: string;
              city?: string;
              languagePreference?: LanguagePreference;
            }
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
              languagePreference?: LanguagePreference;
            };
          }
        } catch {
          // Ignore malformed cache
        }

        await initializeShopAndSeedIfEmpty(
          refreshed.uid,
          refreshed.displayName || '',
          refreshed.email || '',
          {
            ...onboardingMeta,
            languagePreference: onboardingMeta?.languagePreference || lang,
          }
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
    <div
      id="top"
      className="min-h-screen bg-white text-[#17191c] dark:bg-[#121316] dark:text-[#f5f5f6] transition-colors duration-300 flex flex-col"
    >
      {/* Whisper-Quiet Top Bar (Steep Spec: transparent header, no shadow/heavy border) */}
      <header className="sticky top-0 z-40 w-full bg-white/85 dark:bg-[#121316]/85 backdrop-blur-md transition-colors duration-300">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Logo Left */}
          <motion.a
            href="#top"
            whileHover={{ opacity: 0.8 }}
            whileTap={{ scale: 0.98 }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt="DukaanDost AI"
              className="h-7 w-7 rounded-lg shrink-0"
            />
            <span className="text-[16px] font-medium tracking-[-0.01em] text-[#17191c] dark:text-[#f5f5f6]">
              DukaanDost
            </span>
          </motion.a>

          {/* Nav Links Center */}
          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="group relative py-0.5 text-[16px] font-normal text-[#17191c] dark:text-[#e5e5e7] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
                <span className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#17191c] dark:bg-[#f5f5f6] transition-transform duration-200 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>

          {/* Right: Language Switch + Theme Switch + Text Link + Filled Pill */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:inline-flex">
              <LanguageSwitcher lang={lang} onChange={setLang} layoutPrefix="landing-lang" />
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ececec] dark:border-white/15 bg-[#fafafb] dark:bg-[#191b1f] text-[#17191c] dark:text-[#f5f5f6] hover:bg-[#f2f2f3] dark:hover:bg-[#24272d] transition-colors cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.span
                    key="sun"
                    initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Sun className="h-4 w-4" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Moon className="h-4 w-4" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <div className="hidden lg:block">
              <PWAInstallButton />
            </div>

            {!awaitingVerification && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToSection('auth-card', 'signin')}
                  className="hidden sm:inline-block text-[16px] font-normal text-[#17191c] dark:text-[#f5f5f6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.nav.signInArrow}
                </button>
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => scrollToSection('auth-card', 'signup')}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-5 text-[15px] font-normal text-white dark:text-[#17191c] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.nav.getStarted}
                </motion.button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border border-[#ececec] dark:border-white/15 text-[#17191c] dark:text-[#f5f5f6] cursor-pointer"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Hairline Scroll Progress */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollScaleX }}
          className="h-[1.5px] w-full origin-left bg-[#17191c] dark:bg-[#fbe1d1] opacity-70"
        />

        {/* Mobile Nav Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="md:hidden border-b border-[#ececec] dark:border-white/10 bg-white dark:bg-[#121316] px-5 py-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-1">
                <LanguageSwitcher
                  lang={lang}
                  onChange={setLang}
                  layoutPrefix="mobile-landing-lang"
                />
                <PWAInstallButton />
              </div>
              <nav dir={dir} className="flex flex-col space-y-1">
                {navLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-[16px] text-[#17191c] dark:text-[#f5f5f6] hover:bg-[#f2f2f3] dark:hover:bg-[#1d1f24]"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="pt-2 border-t border-[#ececec] dark:border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('auth-card', 'signin')}
                  className="text-[15px] text-[#17191c] dark:text-[#f5f5f6] hover:underline cursor-pointer"
                >
                  {t.nav.signInArrow}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main dir={dir} className="flex-1">
        {/* SECTION 1: Hero Headline + Floating Product Artifact Collage */}
        <section
          id="hero-collage"
          className="mx-auto max-w-[1200px] px-5 pt-12 pb-20 sm:px-8 lg:pt-20 lg:pb-28"
        >
          {/* Centered Editorial Serif Hero */}
          <div className="mx-auto max-w-3xl text-center">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="text-[14px] font-normal text-[#979799] dark:text-[#9aa0ab]"
            >
              {t.hero.eyebrow}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="font-editorial mt-4 text-[#17191c] dark:text-[#f5f5f6]"
              style={{
                fontSize: 'clamp(2.75rem, 6vw, 5.25rem)',
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                textWrap: 'balance',
              }}
            >
              {t.hero.headlinePrefix}{' '}
              <em className="italic">{t.hero.headlineItalic}</em>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="mx-auto mt-6 max-w-xl text-[17px] leading-[1.45] font-normal text-[#777b86] dark:text-[#9aa0ab]"
            >
              {t.hero.subhead}
            </motion.p>

            {/* Paired Filled + Ghost Pill Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.18 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-3"
            >
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => scrollToSection('auth-card', 'signup')}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-6 text-[16px] font-normal text-white dark:text-[#17191c] hover:opacity-90 transition-opacity cursor-pointer"
              >
                {t.hero.primaryCta}
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => scrollToSection('auth-card', 'signin')}
                className="inline-flex h-11 items-center justify-center rounded-full border border-[#17191c] dark:border-[#f5f5f6] bg-transparent px-6 text-[16px] font-normal text-[#17191c] dark:text-[#f5f5f6] hover:bg-[#f2f2f3] dark:hover:bg-[#1d1f24] transition-colors cursor-pointer"
              >
                {t.hero.secondaryCta}
              </motion.button>
            </motion.div>
          </div>

          {/* Floating Product UI Artifacts Collage (Product-First, No Stock Photos) */}
          <div className="relative mt-14 lg:mt-16 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Artifact 1 (Left): Live Catalog Table + Presence Bubble */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className="relative lg:col-span-5 rounded-[20px] bg-white dark:bg-[#191b1f] p-5 border border-black/5 dark:border-white/10 transition-colors"
              style={{ boxShadow: 'var(--shadow-subtle-3)' }}
            >
              {/* Avatar Presence Bubble */}
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex absolute -top-4 -right-3 h-10 w-10 items-center justify-center rounded-full bg-[#dcfce7] text-[#14532d] text-[13px] font-medium shadow-xs"
              >
                AT
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -left-1 h-2.5 w-2.5 rotate-45 bg-[#dcfce7]"
                />
              </motion.div>

              <div className="flex items-center justify-between pb-3 border-b border-[#f2f2f3] dark:border-white/10">
                <span className="text-[14px] font-medium text-[#17191c] dark:text-[#f5f5f6]">
                  {t.hero.catalogTitle}
                </span>
                <span className="text-[13px] text-[#979799] tabular-nums" dir="ltr">
                  PKR · PKT
                </span>
              </div>

              <div className="mt-2 divide-y divide-[#f2f2f3] dark:divide-white/8 text-[13px]">
                {heroInventoryRows.map((row) => (
                  <div
                    key={row.item}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-[#17191c] dark:text-[#e5e5e7] truncate font-normal">
                      {row.item}
                    </span>
                    <div className="flex items-center gap-4 shrink-0 tabular-nums" dir="ltr">
                      <span className="text-[#777b86] dark:text-[#9aa0ab]">
                        {row.stock}
                      </span>
                      <span className="font-medium text-[#17191c] dark:text-[#f5f5f6]">
                        {row.price}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Center/Right Column: Two Stat Artifacts + Interactive AI Composer */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* Artifact 2: Daily Sales Stat Card with Gestural Sienna Line */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  className="relative rounded-[20px] bg-white dark:bg-[#191b1f] p-5 border border-black/5 dark:border-white/10 transition-colors"
                  style={{ boxShadow: 'var(--shadow-subtle-3)' }}
                >
                  <motion.div
                    animate={{ y: [0, 4, 0] }}
                    transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut' }}
                    className="hidden sm:flex absolute -top-3 -right-3 h-10 w-10 items-center justify-center rounded-full bg-[#e0f2fe] text-[#0c4a6e] text-[13px] font-medium shadow-xs"
                  >
                    HR
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 -left-1 h-2.5 w-2.5 rotate-45 bg-[#e0f2fe]"
                    />
                  </motion.div>

                  <p className="text-[14px] font-normal text-[#979799]">
                    {t.hero.salesLabel}
                  </p>
                  <p className="mt-1 text-[22px] font-medium tracking-tight text-[#17191c] dark:text-[#f5f5f6] tabular-nums" dir="ltr">
                    Rs 48,450
                  </p>
                  <p className="mt-0.5 text-[14px] text-[#777b86] dark:text-[#9aa0ab]">
                    {t.hero.salesDelta}
                  </p>

                  {/* Minimal Gestural Chart in Sienna Brown (#5d2a1a) */}
                  <svg
                    viewBox="0 0 220 56"
                    className="mt-3 h-14 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M 4 46 C 36 42, 52 24, 82 28 C 112 32, 134 12, 168 15 C 190 17, 204 8, 216 5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.25"
                      strokeLinecap="round"
                      className="text-[#5d2a1a] dark:text-[#fbe1d1]"
                      initial={{ pathLength: 0, opacity: 0.2 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 1.1, delay: 0.35, ease: 'easeOut' }}
                    />
                    <motion.circle
                      cx="216"
                      cy="5"
                      r="3.5"
                      className="fill-[#5d2a1a] dark:fill-[#fbe1d1]"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 1.35, duration: 0.2 }}
                    />
                  </svg>
                </motion.div>

                {/* Artifact 3: Udhaar Recovery Radial Stat Card */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  className="rounded-[20px] bg-white dark:bg-[#191b1f] p-5 border border-black/5 dark:border-white/10 flex items-center justify-between gap-4 transition-colors"
                  style={{ boxShadow: 'var(--shadow-subtle-3)' }}
                >
                  <div>
                    <p className="text-[14px] font-normal text-[#979799]">
                      {t.hero.udhaarLabel}
                    </p>
                    <p className="mt-1 text-[22px] font-medium tracking-tight text-[#17191c] dark:text-[#f5f5f6] tabular-nums" dir="ltr">
                      86.4%
                    </p>
                    <p className="mt-0.5 text-[14px] text-[#777b86] dark:text-[#9aa0ab]">
                      {t.hero.udhaarDelta}
                    </p>
                  </div>

                  {/* Minimal Gestural Radial Ring */}
                  <svg
                    viewBox="0 0 64 64"
                    className="h-16 w-16 shrink-0 -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="24"
                      fill="none"
                      strokeWidth="5"
                      className="stroke-[#f2f2f3] dark:stroke-white/10"
                    />
                    <motion.circle
                      cx="32"
                      cy="32"
                      r="24"
                      fill="none"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={150.8}
                      className="stroke-[#5d2a1a] dark:stroke-[#fbe1d1]"
                      initial={{ strokeDashoffset: 150.8 }}
                      animate={{ strokeDashoffset: 150.8 * (1 - 0.864) }}
                      transition={{ duration: 1.15, delay: 0.4, ease: 'easeOut' }}
                    />
                  </svg>
                </motion.div>
              </div>

              {/* Artifact 4: Interactive AI Composer Input (Steep Spec) */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-[20px] bg-white dark:bg-[#191b1f] p-4 border border-black/5 dark:border-white/10 transition-colors"
                style={{ boxShadow: 'var(--shadow-subtle-3)' }}
              >
                <form
                  onSubmit={handleComposerSubmit}
                  className="flex items-center gap-2 rounded-[16px] border border-[#ececec] dark:border-white/12 bg-white dark:bg-[#121316] p-2.5"
                >
                  <button
                    type="button"
                    onClick={handleCycleComposerSample}
                    title="Cycle sample prompt"
                    aria-label="Cycle sample prompt"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#777b86] hover:bg-[#f2f2f3] dark:hover:bg-[#1d1f24] transition-colors cursor-pointer"
                  >
                    <AtSign className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerResultVisible((v) => !v)}
                    title="Toggle agent preview"
                    aria-label="Toggle agent preview"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#777b86] hover:bg-[#f2f2f3] dark:hover:bg-[#1d1f24] transition-colors cursor-pointer"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                  <input
                    type="text"
                    dir={dir}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder={t.hero.composerPlaceholder}
                    aria-label={t.hero.composerPlaceholder}
                    className="flex-1 min-w-0 bg-transparent text-[15px] sm:text-[16px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:outline-none"
                  />
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.92 }}
                    aria-label="Preview AI command"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#17191c] dark:bg-[#f5f5f6] text-white dark:text-[#17191c] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </form>

                <AnimatePresence mode="wait">
                  {composerResultVisible && (
                    <motion.div
                      key={`${lang}-${activeSampleIdx}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2 }}
                      className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[#f2f2f3] dark:bg-[#1d1f24] px-4 py-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p dir="ltr" className="font-mono text-[11px] text-[#777b86] dark:text-[#9aa0ab]">
                          {activeSample.tool}
                        </p>
                        <p className="mt-0.5 text-[#17191c] dark:text-[#f5f5f6] truncate">
                          {activeSample.outcome}
                        </p>
                      </div>
                      <span dir="ltr" className="font-medium text-[#17191c] dark:text-[#fbe1d1] tabular-nums shrink-0">
                        {activeSample.amount}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Alternating Fog White Band — 3 Neutral Feature Cards */}
        <section
          id="capabilities"
          className="bg-[#fafafb] dark:bg-[#15171b] py-20 transition-colors duration-300"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
              className="max-w-3xl"
            >
              <h2
                className="font-editorial text-[#17191c] dark:text-[#f5f5f6]"
                style={{
                  fontSize: 'clamp(2.25rem, 4.5vw, 4rem)',
                  lineHeight: 1.2,
                  letterSpacing: '-0.015em',
                  textWrap: 'balance',
                }}
              >
                {t.capabilities.headingPrefix}{' '}
                <em className="italic">{t.capabilities.headingItalic}</em>{' '}
                {t.capabilities.headingSuffix}
              </h2>
              <p className="mt-4 max-w-xl text-[18px] leading-[1.45] font-normal text-[#777b86] dark:text-[#9aa0ab]">
                {t.capabilities.subhead}
              </p>
            </motion.div>

            {/* 3-Column Grid of Neutral Cards (bg #f2f2f3, 24px radius, zero shadow) */}
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {t.capabilities.cards.map((card, idx) => (
                <motion.article
                  key={card.tag}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  whileHover={{ y: -4 }}
                  className="rounded-[24px] bg-[#f2f2f3] dark:bg-[#1d1f24] px-6 py-8 flex flex-col justify-between transition-colors duration-300"
                >
                  <div>
                    {/* Ghost Typographic Tag (#979799, no background, no border) */}
                    <p className="text-[14px] font-normal text-[#979799]">
                      {card.tag}
                    </p>
                    <h3 className="mt-4 text-[20px] leading-[1.3] font-medium text-[#17191c] dark:text-[#f5f5f6]">
                      {card.title}
                    </h3>
                    <p className="mt-3 text-[16px] leading-[1.5] font-normal text-[#17191c]/80 dark:text-[#d4d4d8]">
                      {card.description}
                    </p>
                  </div>

                  {/* Text Link with Arrow (no bg, no border, underline on hover) */}
                  <button
                    type="button"
                    onClick={() => {
                      const targetSample =
                        composerSamples[card.sampleIndex] || composerSamples[0];
                      setComposerText(targetSample.prompt);
                      setActiveSampleIdx(card.sampleIndex);
                      setComposerResultVisible(true);
                      scrollToSection('hero-collage');
                    }}
                    className="mt-6 self-start text-[16px] font-normal text-[#17191c] dark:text-[#f5f5f6] hover:underline cursor-pointer"
                  >
                    {card.linkLabel}
                  </button>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* NEW FUTURISTIC SECTION: AI Agents Command Center & Live Workflow Dashboard */}
        <section
          id="ai-agents-dashboard"
          className="relative bg-[#0d0e11] text-[#f5f5f6] py-24 overflow-hidden transition-colors duration-300 border-y border-white/10"
        >
          {/* Background glowing orbs */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 blur-[120px] pointer-events-none rounded-full" />
          <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-amber-500/10 blur-[100px] pointer-events-none rounded-full" />

          <div className="mx-auto max-w-[1200px] px-5 sm:px-8 relative z-10">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-mono text-emerald-400 mb-4 shadow-inner">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                AUTONOMOUS MULTI-AGENT SWARM ACTIVE
              </div>
              <h2 className="font-editorial text-3xl sm:text-5xl font-normal tracking-tight text-white">
                Meet Your Specialized <em className="italic text-emerald-400">AI Retail Agents</em>
              </h2>
              <p className="mt-4 text-base sm:text-lg text-slate-400 leading-relaxed">
                Watch how DukaanDost AI agents collaborate in real time to process voice orders, audit udhaar khata, scan wholesale invoices, and forecast stockouts autonomously.
              </p>
            </div>

            {/* Interactive Agent Control Center */}
            <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Agent Selector List (Left 5 Cols) */}
              <div className="lg:col-span-5 space-y-3">
                {[
                  {
                    id: 'sales',
                    icon: '🛍️',
                    name: 'Sales & POS Agent',
                    role: 'Voice & text intent router for cash, udhaar & split receipts',
                    status: 'Active · Listening',
                    load: '99.9% uptime',
                  },
                  {
                    id: 'inventory',
                    icon: '📦',
                    name: 'Stock & Velocity Agent',
                    role: 'Calculates 30-day sales velocity & drafts replenishment POs',
                    status: 'Autonomous Monitoring',
                    load: '42 items tracked',
                  },
                  {
                    id: 'udhaar',
                    icon: '📒',
                    name: 'Udhaar Khata Agent',
                    role: 'Tracks customer credit balances & repayment wapsi',
                    status: 'Synced with Ledger',
                    load: 'Zero discrepancy',
                  },
                  {
                    id: 'ocr',
                    icon: '👁️',
                    name: 'Invoice OCR Vision Agent',
                    role: 'Extracts line items, quantities & wholesale cost from bills',
                    status: 'Ready for Vision',
                    load: 'Sub-second parse',
                  },
                ].map((agent) => {
                  const isSelected = activeAgentTab === agent.id;
                  return (
                    <motion.button
                      key={agent.id}
                      type="button"
                      onClick={() => setActiveAgentTab(agent.id as any)}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={`w-full text-left rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex items-start gap-4 ${
                        isSelected
                          ? 'bg-gradient-to-r from-emerald-950/80 to-[#191b1f] border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                          : 'bg-[#15171b]/80 border-white/10 hover:border-white/20 text-slate-300'
                      }`}
                    >
                      <span className="text-2xl p-2 rounded-xl bg-white/5 border border-white/10 shrink-0">
                        {agent.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-white text-sm sm:text-base">
                            {agent.name}
                          </h3>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                            {agent.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          {agent.role}
                        </p>
                        <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-slate-500 border-t border-white/5 pt-2">
                          <span>Status: {agent.load}</span>
                          <span className="text-emerald-400">View Telemetry →</span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Agent Live Telemetry & Execution Trace (Right 7 Cols) */}
              <div className="lg:col-span-7 rounded-[24px] bg-[#15171b] border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
                <div className="absolute top-0 right-0 p-4 font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                  Secure Cloud Firestore · PKT Node
                </div>

                <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                  <div className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse" />
                  <h3 className="font-mono text-sm text-emerald-400 font-semibold tracking-wide">
                    AGENT SWARM TELEMETRY &amp; WORKFLOW TRACE
                  </h3>
                </div>

                <div className="mt-6 space-y-5">
                  <div className="rounded-xl bg-[#0d0e11] border border-white/10 p-4 font-mono text-xs text-slate-300 space-y-2">
                    <p className="text-slate-500"># Incoming User Command / Event:</p>
                    <p className="text-amber-400">
                      &gt; &quot;Aj 5 kg cheeni aur 2 oil bottle sale hui, stock update karo&quot;
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30">
                        Step 1 · Intent Router
                      </span>
                      <span className="text-slate-400">Classified domain: <strong className="text-white">Sales + Inventory</strong></span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30">
                        Step 2 · Tool Execution
                      </span>
                      <span className="text-slate-400">Calling <code className="text-amber-300">create_sale()</code> and <code className="text-amber-300">update_inventory()</code></span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30">
                        Step 3 · Human-in-Loop
                      </span>
                      <span className="text-slate-400">Generated PKR Structured Confirmation Card (Rs 1,680)</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-mono text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-md border border-emerald-500/30">
                        Step 4 · Atomic Commit
                      </span>
                      <span className="text-slate-400">Committed to Firestore transaction &amp; synced IndexedDB cache</span>
                    </div>
                  </div>

                  {/* Simulated Live Agent Stream Box */}
                  <div className="mt-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-amber-950/30 border border-emerald-500/30 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-2">
                        <Terminal className="h-4 w-4" /> Autonomous Swarm Status
                      </span>
                      <span className="text-[11px] font-mono text-emerald-300 bg-emerald-900/50 px-2 py-0.5 rounded">
                        100% Verified
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      All agents are continuously synchronizing inventory thresholds, calculating gross profits in PKR, and safeguarding against stockouts without manual register entries.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Paper White Band — Workflow + Single Accent Blush Peach Card */}
        <section
          id="how-it-works"
          className="bg-white dark:bg-[#121316] py-20 transition-colors duration-300"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              {/* Left 6 Cols: Signifier Heading + 3 Quiet Workflow Steps */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45 }}
                className="lg:col-span-6 space-y-8"
              >
                <div>
                  <p className="text-[14px] font-normal text-[#979799]">
                    {t.workflow.eyebrow}
                  </p>
                  <h2
                    className="font-editorial mt-3 text-[#17191c] dark:text-[#f5f5f6]"
                    style={{
                      fontSize: 'clamp(2rem, 3.6vw, 2.75rem)',
                      lineHeight: 1.25,
                      letterSpacing: '-0.015em',
                      textWrap: 'balance',
                    }}
                  >
                    {t.workflow.heading}
                  </h2>
                </div>

                <div className="space-y-6">
                  {t.workflow.steps.map((step, i) => (
                    <motion.div
                      key={step.num}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.35, delay: i * 0.08 }}
                      className="flex items-start gap-4"
                    >
                      <span className="font-mono text-[14px] text-[#979799] pt-0.5 shrink-0">
                        {step.num}
                      </span>
                      <div>
                        <h3 className="text-[17px] font-medium text-[#17191c] dark:text-[#f5f5f6]">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-[15px] leading-[1.5] text-[#777b86] dark:text-[#9aa0ab]">
                          {step.body}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Right 6 Cols: The Single Accent Peach Card on Paper White (#fbe1d1 / #5d2a1a) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: 0.1 }}
                whileHover={{ y: -3 }}
                className="lg:col-span-6 rounded-[24px] bg-[#fbe1d1] text-[#5d2a1a] dark:bg-[#312018] dark:text-[#fbe1d1] p-8 sm:p-10 transition-colors duration-300"
              >
                <p className="text-[14px] font-normal opacity-80">
                  {t.workflow.spotlightEyebrow}
                </p>
                <h3
                  className="mt-4 text-[24px] sm:text-[26px] leading-[1.22] font-normal tracking-[-0.009em]"
                >
                  {t.workflow.spotlightQuote}
                </h3>
                <p className="mt-6 text-[14px] font-normal opacity-85">
                  {t.workflow.spotlightAttribution}
                </p>

                <div className="mt-8 pt-6 border-t border-[#5d2a1a]/15 dark:border-[#fbe1d1]/15 grid grid-cols-3 gap-4">
                  {t.workflow.spotlightMetrics.map((metric) => (
                    <div key={metric.label}>
                      <p className="text-[20px] font-medium tabular-nums">{metric.value}</p>
                      <p className="text-[13px] opacity-80">{metric.label}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Fog White Band — Shop Sign-In & Onboarding Workspace */}
        <section
          id="auth-card"
          className="bg-[#fafafb] dark:bg-[#15171b] py-20 transition-colors duration-300"
        >
          <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
            <div className="mx-auto max-w-xl text-center">
              <p className="text-[14px] font-normal text-[#979799]">
                {t.auth.sectionEyebrow}
              </p>
              <h2
                className="font-editorial mt-3 text-[#17191c] dark:text-[#f5f5f6]"
                style={{
                  fontSize: 'clamp(2rem, 3.8vw, 2.75rem)',
                  lineHeight: 1.25,
                  letterSpacing: '-0.015em',
                  textWrap: 'balance',
                }}
              >
                {t.auth.sectionHeading}
              </h2>
              <p className="mt-3 text-[16px] leading-[1.45] text-[#777b86] dark:text-[#9aa0ab]">
                {t.auth.sectionSubhead}
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4 }}
              className="mx-auto mt-10 max-w-lg rounded-[24px] bg-white dark:bg-[#191b1f] p-6 sm:p-8 border border-[#ececec] dark:border-white/10 transition-colors duration-300"
              style={{ boxShadow: 'var(--shadow-subtle)' }}
            >
              <AnimatePresence mode="wait">
                {awaitingVerification ? (
                  <motion.div
                    key="verification-gate"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <div>
                      <p className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                        {t.auth.verifyEyebrow}
                      </p>
                      <h3 className="font-editorial mt-1.5 text-[28px] leading-[1.2] text-[#17191c] dark:text-[#f5f5f6]">
                        {t.auth.verifyHeading}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-[#777b86] dark:text-[#9aa0ab]">
                        {t.auth.verifyBodyPrefix}{' '}
                        <span dir="ltr" className="font-medium text-[#17191c] dark:text-[#f5f5f6]">
                          {userEmail || 'your email'}
                        </span>
                        . {t.auth.verifyBodySuffix}
                      </p>
                    </div>

                    {error && (
                      <div className="rounded-[16px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-3 text-[13px] text-rose-800 dark:text-rose-200">
                        {error}
                      </div>
                    )}

                    {notice && (
                      <div className="rounded-[16px] bg-[#fbe1d1]/60 dark:bg-[#312018] px-4 py-3 text-[13px] text-[#5d2a1a] dark:text-[#fbe1d1]">
                        {notice}
                      </div>
                    )}

                    <div className="flex flex-col gap-3 pt-1">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={handleCheckVerification}
                        disabled={submitting}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-6 text-[15px] text-white dark:text-[#17191c] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {submitting ? t.auth.verifyCheckingBtn : t.auth.verifyCheckBtn}
                      </motion.button>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={handleResendVerification}
                          disabled={submitting}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#17191c] dark:border-white/25 px-4 text-[14px] text-[#17191c] dark:text-[#f5f5f6] hover:bg-[#f2f2f3] dark:hover:bg-[#24272d] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-4 w-4" />
                          {t.auth.verifyResendBtn}
                        </button>
                        <button
                          type="button"
                          onClick={handleSignOutPending}
                          disabled={submitting}
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#ececec] dark:border-white/15 px-4 text-[14px] text-[#777b86] dark:text-[#9aa0ab] hover:bg-[#f2f2f3] dark:hover:bg-[#24272d] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" />
                          {t.auth.verifySwitchBtn}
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
                    {/* Animated Mode Switcher */}
                    <div className="grid grid-cols-2 gap-1 rounded-full bg-[#f2f2f3] dark:bg-[#121316] p-1">
                      {(
                        [
                          { id: 'signin', label: t.auth.tabSignIn },
                          { id: 'signup', label: t.auth.tabCreateShop },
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
                            className={`relative rounded-full px-4 py-2 text-[14px] font-normal transition-colors cursor-pointer ${
                              active
                                ? 'text-[#17191c] dark:text-[#f5f5f6]'
                                : 'text-[#777b86] dark:text-[#9aa0ab] hover:text-[#17191c] dark:hover:text-[#f5f5f6]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="steep-auth-tab"
                                transition={{
                                  type: 'spring',
                                  stiffness: 420,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-full bg-white dark:bg-[#24272d] shadow-xs"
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
                          className="mt-4 rounded-[16px] bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-[13px] text-rose-800 dark:text-rose-200"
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
                          className="mt-4 rounded-[16px] bg-[#fbe1d1]/65 dark:bg-[#312018] px-4 py-2.5 text-[13px] text-[#5d2a1a] dark:text-[#fbe1d1]"
                        >
                          {notice}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <form onSubmit={handleEmailAuthSubmit} className="mt-5 space-y-3.5">
                      <AnimatePresence initial={false}>
                        {mode === 'signup' && (
                          <motion.div
                            key="signup-fields"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.18 }}
                            className="space-y-3.5"
                          >
                            <label className="block">
                              <span className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                                {t.auth.shopNameLabel}
                              </span>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={shopName}
                                onChange={(e) => setShopName(e.target.value)}
                                placeholder={t.auth.shopNamePlaceholder}
                                className="mt-1.5 h-11 w-full rounded-[16px] border border-[#ececec] dark:border-white/12 bg-[#fafafb] dark:bg-[#121316] px-4 text-[15px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:border-[#17191c] dark:focus:border-[#f5f5f6] focus:outline-none transition-colors"
                              />
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                              <label className="block">
                                <span className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                                  {t.auth.ownerNameLabel}
                                </span>
                                <input
                                  type="text"
                                  maxLength={80}
                                  value={ownerName}
                                  onChange={(e) => setOwnerName(e.target.value)}
                                  placeholder={t.auth.ownerNamePlaceholder}
                                  className="mt-1.5 h-11 w-full rounded-[16px] border border-[#ececec] dark:border-white/12 bg-[#fafafb] dark:bg-[#121316] px-4 text-[15px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:border-[#17191c] dark:focus:border-[#f5f5f6] focus:outline-none transition-colors"
                                />
                              </label>
                              <label className="block">
                                <span className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                                  {t.auth.cityLabel}
                                </span>
                                <input
                                  type="text"
                                  maxLength={50}
                                  value={city}
                                  onChange={(e) => setCity(e.target.value)}
                                  placeholder={t.auth.cityPlaceholder}
                                  className="mt-1.5 h-11 w-full rounded-[16px] border border-[#ececec] dark:border-white/12 bg-[#fafafb] dark:bg-[#121316] px-4 text-[15px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:border-[#17191c] dark:focus:border-[#f5f5f6] focus:outline-none transition-colors"
                                />
                              </label>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <label className="block">
                        <span className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                          {t.auth.emailLabel}
                        </span>
                        <input
                          type="email"
                          dir="ltr"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="owner@dukaandost.pk"
                          className="mt-1.5 h-11 w-full rounded-[16px] border border-[#ececec] dark:border-white/12 bg-[#fafafb] dark:bg-[#121316] px-4 text-[15px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:border-[#17191c] dark:focus:border-[#f5f5f6] focus:outline-none transition-colors"
                        />
                      </label>

                      {mode !== 'reset' && (
                        <label className="block">
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] text-[#777b86] dark:text-[#9aa0ab]">
                              {t.auth.passwordLabel}
                            </span>
                            {mode === 'signin' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMode('reset');
                                  setError(null);
                                  setNotice(null);
                                }}
                                className="text-[13px] text-[#777b86] dark:text-[#9aa0ab] hover:text-[#17191c] dark:hover:text-[#f5f5f6] hover:underline cursor-pointer"
                              >
                                {t.auth.forgotPassword}
                              </button>
                            )}
                          </div>
                          <div className="relative mt-1.5">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              dir="ltr"
                              required
                              minLength={6}
                              autoComplete={
                                mode === 'signup' ? 'new-password' : 'current-password'
                              }
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder={t.auth.passwordPlaceholder}
                              className="h-11 w-full rounded-[16px] border border-[#ececec] dark:border-white/12 bg-[#fafafb] dark:bg-[#121316] pl-4 pr-11 text-[15px] text-[#17191c] dark:text-[#f5f5f6] placeholder:text-[#a3a6af] focus:border-[#17191c] dark:focus:border-[#f5f5f6] focus:outline-none transition-colors"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#777b86] hover:text-[#17191c] dark:hover:text-[#f5f5f6] cursor-pointer"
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

                      <div className="pt-2 space-y-2.5">
                        <motion.button
                          type="submit"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.985 }}
                          disabled={submitting}
                          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#17191c] dark:bg-[#f5f5f6] px-6 text-[15px] font-normal text-white dark:text-[#17191c] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                        >
                          {submitting
                            ? t.auth.submitting
                            : mode === 'signin'
                            ? t.auth.submitSignIn
                            : mode === 'signup'
                            ? t.auth.submitCreateShop
                            : t.auth.submitReset}
                        </motion.button>

                        {mode === 'reset' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode('signin');
                              setError(null);
                              setNotice(null);
                            }}
                            className="w-full py-1 text-center text-[13px] text-[#777b86] hover:text-[#17191c] dark:hover:text-[#f5f5f6] cursor-pointer"
                          >
                            {t.auth.backToSignIn}
                          </button>
                        )}
                      </div>
                    </form>

                    <div className="my-5 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#ececec] dark:bg-white/10" />
                      <span className="text-[12px] text-[#979799]">{t.auth.or}</span>
                      <div className="h-px flex-1 bg-[#ececec] dark:bg-white/10" />
                    </div>

                    {/* Ghost Pill Google Sign-In */}
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      onClick={handleGoogleSignIn}
                      disabled={submitting}
                      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#17191c] dark:border-[#f5f5f6] bg-transparent px-6 text-[15px] font-normal text-[#17191c] dark:text-[#f5f5f6] hover:bg-[#f2f2f3] dark:hover:bg-[#24272d] disabled:opacity-60 transition-colors cursor-pointer"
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
                      {t.auth.continueGoogle}
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer
        dir={dir}
        className="bg-white dark:bg-[#121316] border-t border-[#f2f2f3] dark:border-white/8 transition-colors duration-300"
      >
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2.5 max-w-sm">
              <div className="flex items-center gap-2.5">
                <img src="/icon.svg" alt="DukaanDost AI" className="h-7 w-7 rounded-lg" />
                <span className="text-[16px] font-medium text-[#17191c] dark:text-[#f5f5f6]">
                  DukaanDost AI
                </span>
              </div>
              <p className="text-[14px] leading-[1.5] text-[#777b86] dark:text-[#9aa0ab]">
                {t.footer.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px] text-[#777b86] dark:text-[#9aa0ab]">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hover:text-[#17191c] dark:hover:text-[#f5f5f6] transition-colors"
                >
                  {item.label}
                </a>
              ))}
              <LanguageSwitcher lang={lang} onChange={setLang} layoutPrefix="footer-lang" />
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 hover:text-[#17191c] dark:hover:text-[#f5f5f6] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    {t.footer.lightMode}
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    {t.footer.darkMode}
                  </>
                )}
              </button>
              <a
                href="#top"
                className="inline-flex items-center gap-1 text-[#17191c] dark:text-[#f5f5f6] hover:underline"
              >
                {t.footer.backToTop}
                <ArrowUp className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#f2f2f3] dark:border-white/8 flex flex-col gap-2 text-[13px] text-[#979799] sm:flex-row sm:items-center sm:justify-between">
            <p>{t.footer.copyright}</p>
            <p>{t.footer.poweredBy}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
