'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language';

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

export function ThemeSync() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  return null;
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const locale = useLanguage();
  const isEn = locale === 'en';

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  function selectTheme(next: ThemeMode) {
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
    listeners.forEach((l) => l());
  }

  const options: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
    { value: 'system', label: isEn ? 'System' : 'Sistem', icon: Monitor },
    { value: 'light', label: isEn ? 'Light' : 'Terang', icon: Sun },
    { value: 'dark', label: isEn ? 'Dark' : 'Gelap', icon: Moon },
  ];

  return (
    <div role="group" aria-label="Pilih tema" className="inline-flex flex-wrap gap-2">
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => selectTheme(opt.value)}
            aria-pressed={active}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer ${
              active
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
