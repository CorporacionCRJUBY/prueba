/**
 * ============================================
 * i18n CONTEXT — Language switching (English USA / Spanish Latin American)
 * ============================================
 * Provides language state, t() translation function, and language toggle.
 * Language is persisted in localStorage.
 */

import React, { createContext, useState, useCallback, useContext, useEffect } from 'react';
import { translations } from './translations';

const I18nContext = createContext(null);

const STORAGE_KEY = 'nda_lang';

export const I18nProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'en' || stored === 'es' ? stored : 'es';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang === 'en' ? 'en-US' : 'es-419';
  }, [lang]);

  const t = useCallback(
    (key, fallback) => {
      const dict = translations[lang] || translations.es;
      return dict[key] || translations.es[key] || fallback || key;
    },
    [lang]
  );

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'es' ? 'en' : 'es'));
  }, []);

  const setLanguage = useCallback((newLang) => {
    if (newLang === 'en' || newLang === 'es') setLang(newLang);
  }, []);

  const value = { lang, t, toggleLang, setLanguage };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Fallback if used outside provider — return no-op
    return {
      lang: 'es',
      t: (key, fallback) => fallback || key,
      toggleLang: () => {},
      setLanguage: () => {},
    };
  }
  return ctx;
};

export default I18nContext;
