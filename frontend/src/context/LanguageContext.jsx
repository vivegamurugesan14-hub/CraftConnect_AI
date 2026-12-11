import React, { createContext, useContext, useMemo, useState } from 'react';
import en from '../locales/en.json';
import ta from '../locales/ta.json';

const translations = { en, ta };
const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    try {
      return (typeof window !== 'undefined' && window.localStorage?.getItem('cc_lang')) || 'en';
    } catch {
      return 'en';
    }
  });

  const changeLanguage = (lang) => {
    const next = lang === 'ta' ? 'ta' : 'en';
    setLanguage(next);
    try {
      if (typeof window !== 'undefined' && window.localStorage?.setItem) {
        window.localStorage.setItem('cc_lang', next);
      }
    } catch {
      // ignore storage errors
    }
  };

  const t = useMemo(() => {
    const dict = translations[language] || en;
    return (key) => {
      const parts = String(key).split('.');
      let cur = dict;
      for (const p of parts) {
        cur = cur?.[p];
      }
      return typeof cur === 'string' ? cur : key;
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
};
