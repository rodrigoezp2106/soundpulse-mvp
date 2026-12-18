import { useEffect, useState } from 'react';
import { TimeRange } from '../spotify/types';

export type Language = 'es' | 'en';

const LANGUAGE_STORAGE_KEY = 'vd_language';
const LANGUAGE_CHANGE_EVENT = 'vibedeck-language-change';

export function useLanguage(): Language {
  const [language, setLanguage] = useState<Language>(() =>
    localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'es'
  );

  useEffect(() => {
    const handleLanguageChange = (event: Event) => {
      const next = (event as CustomEvent<Language>).detail;
      if (next === 'es' || next === 'en') setLanguage(next);
    };

    window.addEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);
    return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);
  }, []);

  return language;
}

export function localize(language: Language, spanish: string, english: string): string {
  return language === 'en' ? english : spanish;
}

export function getTimeRangeLabel(language: Language, timeRange: TimeRange): string {
  if (language === 'en') {
    return {
      short_term: 'Last 4 weeks',
      medium_term: 'Last 6 months',
      long_term: 'Last year',
    }[timeRange];
  }

  return {
    short_term: 'Últimas 4 semanas',
    medium_term: 'Últimos 6 meses',
    long_term: 'Último año',
  }[timeRange];
}