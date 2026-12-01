import { createContext, useContext } from 'react';
import en, { type Dict } from './en';

export type Locale = 'en-GB' | 'ar-EG' | 'ar-SA';
export type Flag = 'uk' | 'eg' | 'sa';

/** UK flag for English, Egypt for Egyptian Arabic, Saudi Arabia for standard Arabic. */
export const LOCALES: { id: Locale; dir: 'ltr' | 'rtl'; flag: Flag }[] = [
  { id: 'en-GB', dir: 'ltr', flag: 'uk' },
  { id: 'ar-EG', dir: 'rtl', flag: 'eg' },
  { id: 'ar-SA', dir: 'rtl', flag: 'sa' },
];

export interface I18n {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: Dict;
  setLocale: (locale: Locale) => void;
}

export const I18nContext = createContext<I18n>({ locale: 'en-GB', dir: 'ltr', t: en, setLocale: () => {} });

export const useI18n = () => useContext(I18nContext);
