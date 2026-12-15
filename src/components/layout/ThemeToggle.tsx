'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';

type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'kasflow-theme';
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  return (localStorage.getItem(STORAGE_KEY) as ThemeMode | null) ?? 'system';
}

function getServerSnapshot(): ThemeMode {
  return 'system';
}

function applyTheme(next: ThemeMode) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  if (next === 'light') root.classList.add('light');
  if (next === 'dark') root.classList.add('dark');
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  function cycleTheme() {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
    listeners.forEach((l) => l());
  }

  const label = mode === 'light' ? 'Terang' : mode === 'dark' ? 'Gelap' : 'Sistem';

  return (
    <button
      type="button"
      onClick={cycleTheme}
      title={`Tema: ${label}`}
      aria-label={`Ubah tema (saat ini ${label})`}
      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-bg)] transition-colors cursor-pointer"
    >
      {mode === 'light' && <Sun className="h-4 w-4" />}
      {mode === 'dark' && <Moon className="h-4 w-4" />}
      {mode === 'system' && <Monitor className="h-4 w-4" />}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
