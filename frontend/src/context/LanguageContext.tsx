import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'en' | 'ta';

const LANGUAGE_STORAGE_KEY = 'pagirvu_language';

function readInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'ta' ? 'ta' : 'en';
  } catch {
    return 'en';
  }
}

let activeLanguageSnapshot: AppLanguage = readInitialLanguage();

export function getAppLanguage(): AppLanguage {
  return activeLanguageSnapshot;
}

export function trText(en: string, ta: string): string {
  return activeLanguageSnapshot === 'ta' ? ta : en;
}

interface LanguageContextValue {
  language: AppLanguage;
  isTamil: boolean;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  tr: (en: string, ta: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => readInitialLanguage());

  useEffect(() => {
    activeLanguageSnapshot = language;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'ta' ? 'ta' : 'en';
    }
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore storage quota errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    activeLanguageSnapshot = lang;
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'ta' : 'en';
      activeLanguageSnapshot = next;
      return next;
    });
  }, []);

  const tr = useCallback(
    (en: string, ta: string) => (language === 'ta' ? ta : en),
    [language],
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        isTamil: language === 'ta',
        setLanguage,
        toggleLanguage,
        tr,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: activeLanguageSnapshot,
      isTamil: activeLanguageSnapshot === 'ta',
      setLanguage: (lang) => {
        activeLanguageSnapshot = lang;
      },
      toggleLanguage: () => {
        activeLanguageSnapshot = activeLanguageSnapshot === 'en' ? 'ta' : 'en';
      },
      tr: trText,
    };
  }
  return ctx;
}
