import { useCallback } from 'react';
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import bn from './bn';

// English text is the key. A missing Bangla line simply shows the English one.
const fromDevice = () => {
  try {
    return String(Intl.DateTimeFormat().resolvedOptions().locale || '').toLowerCase().startsWith('bn') ? 'bn' : 'en';
  } catch {
    return 'en';
  }
};

export const useLang = create((set) => ({
  lang: fromDevice(),
  load: async () => {
    try {
      const v = await SecureStore.getItemAsync('lang');
      if (v === 'bn' || v === 'en') set({ lang: v });
    } catch {}
  },
  setLang: async (lang) => {
    set({ lang });
    try { await SecureStore.setItemAsync('lang', lang); } catch {}
  },
}));

const DIGITS = '০১২৩৪৫৬৭৮৯';
export const bnDigits = (s) => String(s).replace(/\d/g, (d) => DIGITS[d]);

export function translate(lang, text, vars) {
  let s = lang === 'bn' && bn[text] ? bn[text] : text;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
  return lang === 'bn' ? bnDigits(s) : s;
}

// const t = useT();  t('Log in')  t('Resend code in {s}', { s: 30 })
export function useT() {
  const lang = useLang((s) => s.lang);
  return useCallback((text, vars) => translate(lang, text, vars), [lang]);
}
