'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatFullDateId, FULL_MONTHS_ID } from '@/lib/harian/calculations';

type DatePickerIdProps = {
  value: string; // YYYY-MM-DD
  onChange: (nextIso: string) => void;
  ariaLabel?: string;
  align?: 'left' | 'right';
  openUp?: boolean;
};

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function DatePickerId({
  value,
  onChange,
  ariaLabel = 'Pilih tanggal',
  align = 'left',
  openUp = false,
}: DatePickerIdProps) {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => Number(value.slice(0, 4)) || 2026);
  const [viewMonth, setViewMonth] = useState(() => Number(value.slice(5, 7)) || 12);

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

  function shiftViewMonth(delta: number) {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth() + 1);
  }

  // Build Monday-first calendar grid
  const firstDay = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
  const startDow = firstDay.getUTCDay(); // 0=Sun..6=Sat
  const leadingBlanks = startDow === 0 ? 6 : startDow - 1;
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setViewYear(Number(value.slice(0, 4)) || 2026);
          setViewMonth(Number(value.slice(5, 7)) || 12);
          setOpen((o) => !o);
        }}
        aria-label={ariaLabel}
        aria-expanded={open}
        className="w-full min-h-[44px] inline-flex items-center justify-between gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium text-[var(--color-text)] hover:border-[var(--color-primary)] cursor-pointer"
      >
        <span className="tabular-nums truncate">{formatFullDateId(value)}</span>
        <Calendar className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Kalender"
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} ${
            openUp ? 'bottom-12' : 'top-12'
          } z-50 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-xl space-y-3`}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftViewMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold">
              {FULL_MONTHS_ID[(viewMonth - 1) % 12]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => shiftViewMonth(1)}
              aria-label="Bulan berikutnya"
              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--color-text-muted)]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, idx) => {
              if (day === null) return <div key={`b-${idx}`} />;
              const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const selected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`h-8 w-8 mx-auto rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--color-text)] hover:bg-[var(--color-bg)]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
