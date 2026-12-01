import { useEffect, useMemo, useState, type ReactNode } from 'react';
import en from './en';
import arEG from './ar-eg';
import arSA from './ar-sa';
import { I18nContext, LOCALES, type Locale } from './context';

const KEY = 'os-sim-locale';
const DICTS = { 'en-GB': en, 'ar-EG': arEG, 'ar-SA': arSA };

function initialLocale(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && saved in DICTS) return saved as Locale;
  } catch {
    // Storage can be blocked; fall back to English.
  }
  return 'en-GB';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const dir = LOCALES.find(l => l.id === locale)!.dir;

  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = dir;
    document.title = DICTS[locale].appTitle;
    try {
      localStorage.setItem(KEY, locale);
    } catch {
      // Not critical: the language just won't be remembered.
    }
  }, [locale, dir]);

  const value = useMemo(() => ({ locale, dir, t: DICTS[locale], setLocale }), [locale, dir]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export default I18nProvider;
