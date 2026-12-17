'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';

type ThemeMode = 'system' | 'light' | 'dark';

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>('system');

  useEffect(() => {
    const saved = (localStorage.getItem('kasflow-theme') as ThemeMode | null) ?? 'system';
    setMode(saved);
    applyTheme(saved);
  }, []);

  function applyTheme(next: ThemeMode) {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    if (next === 'light') root.classList.add('light');
    if (next === 'dark') root.classList.add('dark');
  }

  function cycleTheme() {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode(next);
    localStorage.setItem('kasflow-theme', next);
    applyTheme(next);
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
