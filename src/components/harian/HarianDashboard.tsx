'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildBalanceTrendSeries,
  buildExpenseByCategory,
  buildIncomeExpenseSeries,
  calculatePeriodSummary,
  formatAxisNumber,
  formatFullDateId,
  formatRupiah,
  formatShortDateId,
  getPeriodRange,
  getTodayWib,
} from '@/lib/harian/calculations';
import { CategoryIcon } from '@/lib/harian/category-icons';
import { useHarian } from './HarianProvider';

type PeriodPreset = 'today' | '7d' | '30d' | 'month' | 'last_month' | 'year' | 'custom';

const PERIOD_OPTIONS: Array<{ value: PeriodPreset; label: string }> = [
  { value: 'today', label: 'Hari Ini' },
  { value: '7d', label: '7 Hari' },
  { value: '30d', label: '30 Hari' },
  { value: 'month', label: 'Bulan Ini' },
  { value: 'last_month', label: 'Bulan Lalu' },
  { value: 'year', label: 'Tahun Ini' },
  { value: 'custom', label: 'Kustom' },
];

function formatDeltaLabel(current: number, previous: number): string {
  if (previous === 0) {
    return current === 0 ? 'Sama dengan periode lalu' : 'Baru di periode ini';
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return 'Sama dengan periode lalu';
  return pct > 0 ? `Naik ${pct}% dari periode lalu` : `Turun ${Math.abs(pct)}% dari periode lalu`;
}

export function HarianDashboard() {
  const { wallets, categories, transactions } = useHarian();
  const [preset, setPreset] = useState<PeriodPreset>('month');
  const [customStart, setCustomStart] = useState(getTodayWib().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(getTodayWib());

  const range = useMemo(() => {
    if (preset === 'custom') {
      const start = customStart <= customEnd ? customStart : customEnd;
      const end = customStart <= customEnd ? customEnd : customStart;
      return { start, end, prevStart: start, prevEnd: end };
    }
    return getPeriodRange(preset);
  }, [preset, customStart, customEnd]);

  const summary = useMemo(
    () => calculatePeriodSummary(transactions, range.start, range.end),
    [transactions, range]
  );

  const prevSummary = useMemo(
    () => calculatePeriodSummary(transactions, range.prevStart, range.prevEnd),
    [transactions, range]
  );

  const incomeExpenseData = useMemo(
    () => buildIncomeExpenseSeries(transactions, range.start, range.end),
    [transactions, range]
  );

  const categorySlices = useMemo(
    () => buildExpenseByCategory(transactions, categories, range.start, range.end),
    [transactions, categories, range]
  );

  const balanceTrendData = useMemo(
    () => buildBalanceTrendSeries(wallets, transactions, range.start, range.end),
    [wallets, transactions, range]
  );

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const recentTxs = transactions.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold">Ringkasan Harian</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {PERIOD_OPTIONS.find((o) => o.value === preset)?.label} ({formatFullDateId(range.start)} s/d {formatFullDateId(range.end)})
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2">
          <div
            role="group"
            aria-label="Filter periode"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = preset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreset(opt.value)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                aria-label="Tanggal mulai"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-xs"
              />
              <span className="text-xs text-[var(--color-text-muted)]">s/d</span>
              <input
                type="date"
                aria-label="Tanggal akhir"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* 2 Kartu Angka (Pemasukan & Pengeluaran) */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Pemasukan Periode Ini</p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-income)]">
            + {formatRupiah(summary.totalMasuk)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {preset === 'custom' ? 'Periode kustom' : formatDeltaLabel(summary.totalMasuk, prevSummary.totalMasuk)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Pengeluaran Periode Ini</p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-expense)]">
            − {formatRupiah(summary.totalKeluar)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {preset === 'custom' ? 'Periode kustom' : formatDeltaLabel(summary.totalKeluar, prevSummary.totalKeluar)}
          </p>
        </div>
      </div>

      {/* 3 Grafik Inti */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Grafik 1: Pemasukan vs Pengeluaran */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <h2 className="text-base font-bold">Pemasukan vs Pengeluaran</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeExpenseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                <Bar dataKey="masuk" name="Pemasukan" fill="#16A34A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="keluar" name="Pengeluaran" fill="#E11D48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Grafik 2: Pengeluaran per Kategori (gaya Wallet: total Rp di tengah, daftar di bawah) */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
          <h2 className="text-base font-bold">Pengeluaran per Kategori</h2>
          {categorySlices.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--color-text-muted)]">
              Belum ada pengeluaran di periode ini.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySlices}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {categorySlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) => [
                        formatRupiah(Number(val ?? 0)),
                        String(name ?? ''),
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
                    Total
                  </span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatRupiah(summary.totalKeluar)}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-[var(--color-border)] text-xs">
                {categorySlices.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-3 py-2">
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-medium truncate">{s.name}</span>
                    </span>
                    <span className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-[var(--color-text-muted)] font-medium">
                        {s.percent}%
                      </span>
                      <span className="font-bold">{formatRupiah(s.value)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Grafik 3: Tren Saldo */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3 lg:col-span-2">
          <div>
            <h2 className="text-base font-bold">Tren Saldo</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Perkembangan total saldo seluruh dompet</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={balanceTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                <Line
                  type="monotone"
                  dataKey="saldo"
                  name="Total Saldo"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Transaksi Terbaru */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Transaksi Terbaru</h2>
          <Link
            href="/harian/transaksi"
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        {recentTxs.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            Belum ada transaksi. Tekan <strong>+ Catat</strong> untuk mulai mencatat.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {recentTxs.map((tx) => {
              const cat = tx.category_id ? categoryMap.get(tx.category_id) : undefined;
              const catName = cat?.nama || 'Tanpa Kategori';
              const catColor = cat?.warna ?? '#0F766E';
              const prefix = tx.jenis === 'masuk' ? '+' : '−';
              const color =
                tx.jenis === 'masuk'
                  ? 'text-[var(--color-income)]'
                  : 'text-[var(--color-expense)]';

              return (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-8 w-8 shrink-0 rounded-xl inline-flex items-center justify-center text-white"
                      style={{ backgroundColor: catColor }}
                    >
                      <CategoryIcon name={cat?.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{catName}</p>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">
                        {formatShortDateId(tx.tanggal)}
                        {tx.catatan ? ` · ${tx.catatan}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold tabular-nums shrink-0 ${color}`}>
                    {prefix} {formatRupiah(tx.nominal)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
