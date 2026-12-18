'use client';

import { useEffect, useSyncExternalStore } from 'react';

export type AppLocale = 'id' | 'en';

const STORAGE_KEY = 'kasflow-lang';
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): AppLocale {
  if (typeof window === 'undefined') return 'id';
  const val = localStorage.getItem(STORAGE_KEY);
  return val === 'en' ? 'en' : 'id';
}

function getServerSnapshot(): AppLocale {
  return 'id';
}

export function setAppLocale(next: AppLocale) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.lang = next;
  }
  listeners.forEach((l) => l());
}

export function useLanguage(): AppLocale {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return locale;
}
