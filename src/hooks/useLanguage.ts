import { useCallback, useEffect, useState } from 'react';
import type { LanguagePreference } from '../types/domain';

const STORAGE_KEY = 'dukaandost_language';
const EVENT_NAME = 'dukaandost:language-change';

function getInitialLanguage(): LanguagePreference {
  if (typeof window === 'undefined') return 'roman_urdu';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'urdu' || saved === 'roman_urdu' || saved === 'english') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'roman_urdu';
}

export function useLanguage() {
  const [lang, setLangState] = useState<LanguagePreference>(getInitialLanguage);

  useEffect(() => {
    const onSync = (ev: Event) => {
      const next = (ev as CustomEvent<LanguagePreference>).detail;
      if (next === 'urdu' || next === 'roman_urdu' || next === 'english') {
        setLangState(next);
      }
    };
    window.addEventListener(EVENT_NAME, onSync);
    return () => window.removeEventListener(EVENT_NAME, onSync);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'urdu' ? 'ur' : 'en';
  }, [lang]);

  const setLang = useCallback((next: LanguagePreference) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new CustomEvent<LanguagePreference>(EVENT_NAME, { detail: next }));
  }, []);

  return {
    lang,
    setLang,
    isUrdu: lang === 'urdu',
    dir: lang === 'urdu' ? ('rtl' as const) : ('ltr' as const),
  };
}
