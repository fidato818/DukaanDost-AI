import { useCallback, useEffect } from 'react';
import type { LanguagePreference } from '../types/domain';
import { useAppDispatch, useAppSelector } from '../store';
import { setLanguage } from '../store/shopSlice';

const STORAGE_KEY = 'dukaandost_language';
const EVENT_NAME = 'dukaandost:language-change';

export function useLanguage() {
  const dispatch = useAppDispatch();
  const lang = useAppSelector((s) => s.shop.language);

  useEffect(() => {
    const onSync = (ev: Event) => {
      const next = (ev as CustomEvent<LanguagePreference>).detail;
      if (next === 'urdu' || next === 'roman_urdu' || next === 'english') {
        dispatch(setLanguage(next));
      }
    };
    window.addEventListener(EVENT_NAME, onSync);
    return () => window.removeEventListener(EVENT_NAME, onSync);
  }, [dispatch]);

  useEffect(() => {
    document.documentElement.lang = lang === 'urdu' ? 'ur' : 'en';
  }, [lang]);

  const setLang = useCallback((next: LanguagePreference) => {
    dispatch(setLanguage(next));
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new CustomEvent<LanguagePreference>(EVENT_NAME, { detail: next }));
  }, [dispatch]);

  return {
    lang,
    setLang,
    isUrdu: lang === 'urdu',
    dir: lang === 'urdu' ? ('rtl' as const) : ('ltr' as const),
  };
}
