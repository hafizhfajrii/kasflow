'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown } from 'lucide-react';

export type SelectOption = {
  value: string;
  label: string;
  color?: string;
  icon?: ReactNode;
};

type SelectIdProps = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel?: string;
  id?: string;
  className?: string;
  compact?: boolean;
};

export function SelectId({
  value,
  onChange,
  options,
  ariaLabel,
  id,
  className = '',
  compact = false,
}: SelectIdProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, nav')) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    queueMicrotask(() => setOpen(false));
  }, [pathname]);

  const selected = options.find((o) => o.value === value) ?? options[0];

  function renderPrefix(opt?: SelectOption) {
    if (!opt) return null;
    if (opt.icon) {
      return (
        <span
          className="h-5 w-5 shrink-0 rounded-md inline-flex items-center justify-center text-white"
          style={{ backgroundColor: opt.color ?? '#0F766E' }}
        >
          {opt.icon}
        </span>
      );
    }
    if (opt.color) {
      return (
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: opt.color }}
        />
      );
    }
    return null;
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full ${compact ? 'min-h-[40px]' : 'min-h-[44px]'} inline-flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm text-[var(--color-text)] hover:border-[var(--color-primary)] transition-colors cursor-pointer`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {renderPrefix(selected)}
          <span className="truncate">{selected?.label ?? ''}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform ${
            open ? 'rotate-180 text-[var(--color-primary)]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 mt-1.5 z-50 max-h-56 overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-xl"
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full min-h-[38px] flex items-center justify-between gap-2 rounded-lg px-3 text-left text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {renderPrefix(opt)}
                  <span className="truncate">{opt.label}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
