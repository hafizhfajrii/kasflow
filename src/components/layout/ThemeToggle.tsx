'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/language';

type ThemeMode = 'system' | 'light' | 'dark';
type LightSurface = 'default' | 'warm';
type DarkSurface = 'default' | 'oled';

const THEME_KEY = 'kasflow-theme';
const LIGHT_SURFACE_KEY = 'kasflow-light-surface';
const DARK_SURFACE_KEY = 'kasflow-dark-surface';

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function notify() {
  listeners.forEach((l) => l());
}

function getThemeSnapshot(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const raw = localStorage.getItem(THEME_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  // Migrate older values if user previously picked warm/oled directly
  if (raw === 'warm') return 'light';
  if (raw === 'oled') return 'dark';
  return 'system';
}

function getLightSurfaceSnapshot(): LightSurface {
  if (typeof window === 'undefined') return 'default';
  const raw = localStorage.getItem(LIGHT_SURFACE_KEY);
  if (raw === 'warm' || raw === 'default') return raw;
  return localStorage.getItem(THEME_KEY) === 'warm' ? 'warm' : 'default';
}

function getDarkSurfaceSnapshot(): DarkSurface {
  if (typeof window === 'undefined') return 'default';
  const raw = localStorage.getItem(DARK_SURFACE_KEY);
  if (raw === 'oled' || raw === 'default') return raw;
  return localStorage.getItem(THEME_KEY) === 'oled' ? 'oled' : 'default';
}

function getSystemDarkSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ?? false;
}

function getResolvedDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return getSystemDarkSnapshot();
}

function applyAppearance(mode: ThemeMode, lightSurface: LightSurface, darkSurface: DarkSurface) {
  const root = document.documentElement;
  root.classList.remove('light', 'warm', 'dark', 'oled');

  if (mode === 'light') {
    root.classList.add(lightSurface === 'warm' ? 'warm' : 'light');
    return;
  }
  if (mode === 'dark') {
    root.classList.add(darkSurface === 'oled' ? 'oled' : 'dark');
    return;
  }

  const prefersDark = getSystemDarkSnapshot();
  if (prefersDark && darkSurface === 'oled') {
    root.classList.add('oled');
  } else if (!prefersDark && lightSurface === 'warm') {
    root.classList.add('warm');
  }
}

export function ThemeSync() {
  const mode = useSyncExternalStore(subscribe, getThemeSnapshot, () => 'system' as ThemeMode);
  const lightSurface = useSyncExternalStore(
    subscribe,
    getLightSurfaceSnapshot,
    () => 'default' as LightSurface
  );
  const darkSurface = useSyncExternalStore(
    subscribe,
    getDarkSurfaceSnapshot,
    () => 'default' as DarkSurface
  );

  useEffect(() => {
    applyAppearance(mode, lightSurface, darkSurface);
    if (mode !== 'system' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyAppearance('system', lightSurface, darkSurface);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [mode, lightSurface, darkSurface]);

  return null;
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, getThemeSnapshot, () => 'system' as ThemeMode);
  const lightSurface = useSyncExternalStore(
    subscribe,
    getLightSurfaceSnapshot,
    () => 'default' as LightSurface
  );
  const darkSurface = useSyncExternalStore(
    subscribe,
    getDarkSurfaceSnapshot,
    () => 'default' as DarkSurface
  );
  const locale = useLanguage();
  const isEn = locale === 'en';
  const isDark = getResolvedDark(mode);

  useEffect(() => {
    applyAppearance(mode, lightSurface, darkSurface);
  }, [mode, lightSurface, darkSurface]);

  function selectTheme(next: ThemeMode) {
    localStorage.setItem(THEME_KEY, next);
    applyAppearance(next, lightSurface, darkSurface);
    notify();
  }

  function selectLightSurface(next: LightSurface) {
    localStorage.setItem(LIGHT_SURFACE_KEY, next);
    applyAppearance(mode, next, darkSurface);
    notify();
  }

  function selectDarkSurface(next: DarkSurface) {
    localStorage.setItem(DARK_SURFACE_KEY, next);
    applyAppearance(mode, lightSurface, next);
    notify();
  }

  const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
    { value: 'system', label: isEn ? 'System' : 'Sistem', icon: Monitor },
    { value: 'light', label: isEn ? 'Light' : 'Terang', icon: Sun },
    { value: 'dark', label: isEn ? 'Dark' : 'Gelap', icon: Moon },
  ];

  const surfaceOptions = isDark
    ? [
        {
          value: 'default' as const,
          label: isEn ? 'Standard' : 'Standar',
          swatch: '#121214',
          active: darkSurface === 'default',
          onSelect: () => selectDarkSurface('default'),
        },
        {
          value: 'oled' as const,
          label: isEn ? 'Pure Black' : 'Hitam Pekat',
          swatch: '#000000',
          active: darkSurface === 'oled',
          onSelect: () => selectDarkSurface('oled'),
        },
      ]
    : [
        {
          value: 'default' as const,
          label: isEn ? 'Standard' : 'Standar',
          swatch: '#F8FAFC',
          active: lightSurface === 'default',
          onSelect: () => selectLightSurface('default'),
        },
        {
          value: 'warm' as const,
          label: isEn ? 'Warm' : 'Hangat',
          swatch: '#F5EFE6',
          active: lightSurface === 'warm',
          onSelect: () => selectLightSurface('warm'),
        },
      ];

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Pilih tema" className="flex flex-wrap gap-2">
        {themeOptions.map((opt) => {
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
              <Icon className="h-4 w-4 shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 pt-1 border-t border-[var(--color-border)]/70">
        <p className="text-xs font-semibold text-[var(--color-text-muted)]">
          {isEn ? 'Surface Tone' : 'Warna Permukaan'}
        </p>
        <div role="group" aria-label="Pilih warna permukaan" className="flex flex-wrap gap-2">
          {surfaceOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={opt.onSelect}
              aria-pressed={opt.active}
              className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                opt.active
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                  : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
              }`}
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-[var(--color-border)] shrink-0"
                style={{ backgroundColor: opt.swatch }}
              />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
