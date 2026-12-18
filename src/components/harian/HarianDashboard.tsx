'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildBalanceTrendSeries,
  buildDailyExpenseWithAverage,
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
import { DatePickerId } from '@/components/ui/DatePickerId';
import { useLanguage } from '@/lib/i18n/language';
import { useHarian } from './HarianProvider';

type PeriodPreset = 'today' | '7d' | '30d' | 'month' | 'last_month' | 'year' | 'custom';
type ChartMode = 'bar' | 'line';

function ChartModeToggle({
  mode,
  onChange,
  isEn,
}: {
  mode: ChartMode;
  onChange: (next: ChartMode) => void;
  isEn: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={isEn ? 'Chart type' : 'Tipe grafik'}
      className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange('bar')}
        aria-pressed={mode === 'bar'}
        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
          mode === 'bar'
            ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
        }`}
      >
        Bar
      </button>
      <button
        type="button"
        onClick={() => onChange('line')}
        aria-pressed={mode === 'line'}
        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
          mode === 'line'
            ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm'
            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
        }`}
      >
        {isEn ? 'Line' : 'Garis'}
      </button>
    </div>
  );
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--color-card)',
  borderColor: 'var(--color-border)',
  borderRadius: '12px',
  color: 'var(--color-text)',
  fontSize: '12px',
};

export function HarianDashboard() {
  const locale = useLanguage();
  const isEn = locale === 'en';
  const { categories, transactions } = useHarian();
  const [preset, setPreset] = useState<PeriodPreset>('month');
  const [customStart, setCustomStart] = useState(getTodayWib().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(getTodayWib());
  const [selectedSliceName, setSelectedSliceName] = useState<string | null>(null);
  const [ieChartMode, setIeChartMode] = useState<ChartMode>('bar');
  const [dailyAvgChartMode, setDailyAvgChartMode] = useState<ChartMode>('bar');

  useEffect(() => {
    if (selectedSliceName === null) return;
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, nav')) return;
      if (target?.closest('.recharts-sector, [data-donut-item="true"]')) return;
      setSelectedSliceName(null);
    }
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [selectedSliceName]);

  const periodOptions: Array<{ value: PeriodPreset; label: string }> = [
    { value: 'today', label: isEn ? 'Today' : 'Hari Ini' },
    { value: '7d', label: isEn ? '7 Days' : '7 Hari' },
    { value: '30d', label: isEn ? '30 Days' : '30 Hari' },
    { value: 'month', label: isEn ? 'This Month' : 'Bulan Ini' },
    { value: 'last_month', label: isEn ? 'Last Month' : 'Bulan Lalu' },
    { value: 'year', label: isEn ? 'This Year' : 'Tahun Ini' },
    { value: 'custom', label: isEn ? 'Custom' : 'Kustom' },
  ];

  function formatDeltaLabel(current: number, previous: number): string {
    if (previous === 0) {
      if (current === 0) return isEn ? 'Same as previous period' : 'Sama dengan periode lalu';
      return isEn ? 'New in this period' : 'Baru di periode ini';
    }
    const pct = Math.round(((current - previous) / previous) * 100);
    if (pct === 0) return isEn ? 'Same as previous period' : 'Sama dengan periode lalu';
    if (isEn) {
      return pct > 0 ? `Up ${pct}% from previous period` : `Down ${Math.abs(pct)}% from previous period`;
    }
    return pct > 0 ? `Naik ${pct}% dari periode lalu` : `Turun ${Math.abs(pct)}% dari periode lalu`;
  }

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

  const chartGranularity = preset === 'year' ? 'month' : 'day';

  const incomeExpenseData = useMemo(
    () => buildIncomeExpenseSeries(transactions, range.start, range.end, chartGranularity),
    [transactions, range, chartGranularity]
  );

  const categorySlices = useMemo(
    () => buildExpenseByCategory(transactions, categories, range.start, range.end),
    [transactions, categories, range]
  );

  const activeSlice = useMemo(
    () => categorySlices.find((s) => s.name === selectedSliceName) ?? null,
    [categorySlices, selectedSliceName]
  );

  const balanceTrendData = useMemo(
    () => buildBalanceTrendSeries([], transactions, range.start, range.end, chartGranularity),
    [transactions, range, chartGranularity]
  );

  const dailyExpenseAvg = useMemo(
    () => buildDailyExpenseWithAverage(transactions, range.start, range.end),
    [transactions, range]
  );

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const recentTxs = useMemo(
    () => [...transactions].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5),
    [transactions]
  );

  function toggleSlice(name: string) {
    setSelectedSliceName((prev) => (prev === name ? null : name));
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold">{isEn ? 'Personal Summary' : 'Ringkasan Harian'}</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {periodOptions.find((o) => o.value === preset)?.label} ({formatFullDateId(range.start)} s/d{' '}
            {formatFullDateId(range.end)})
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2">
          <div
            role="group"
            aria-label="Filter periode"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
          >
            {periodOptions.map((opt) => {
              const active = preset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPreset(opt.value);
                    setSelectedSliceName(null);
                  }}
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
              <div className="w-40">
                <DatePickerId value={customStart} onChange={setCustomStart} ariaLabel="Tanggal mulai" />
              </div>
              <span className="text-xs text-[var(--color-text-muted)]">s/d</span>
              <div className="w-40">
                <DatePickerId value={customEnd} onChange={setCustomEnd} ariaLabel="Tanggal akhir" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3 Kartu Angka (Pemasukan, Pengeluaran, & Rata-rata Pengeluaran) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            {isEn ? 'Income This Period' : 'Pemasukan Periode Ini'}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-income)]">
            + {formatRupiah(summary.totalMasuk)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {preset === 'custom'
              ? isEn
                ? 'Custom range'
                : 'Periode kustom'
              : formatDeltaLabel(summary.totalMasuk, prevSummary.totalMasuk)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            {isEn ? 'Expenses This Period' : 'Pengeluaran Periode Ini'}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-expense)]">
            − {formatRupiah(summary.totalKeluar)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {preset === 'custom'
              ? isEn
                ? 'Custom range'
                : 'Periode kustom'
              : formatDeltaLabel(summary.totalKeluar, prevSummary.totalKeluar)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            {isEn ? 'Average Expense' : 'Rata-rata Pengeluaran'}
          </p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-expense)]">
            {formatRupiah(dailyExpenseAvg.average)}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {isEn
              ? `Per day (${dailyExpenseAvg.dayCount} ${dailyExpenseAvg.dayCount === 1 ? 'day' : 'days'})`
              : `Per hari (${dailyExpenseAvg.dayCount} hari)`}
          </p>
        </div>
      </div>

      {/* 4 Grafik Inti */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Grafik 1: Pemasukan vs Pengeluaran */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">
              {isEn ? 'Income vs Expenses' : 'Pemasukan vs Pengeluaran'}
            </h2>
            <ChartModeToggle mode={ieChartMode} onChange={setIeChartMode} isEn={isEn} />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {ieChartMode === 'bar' ? (
                <BarChart data={incomeExpenseData}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text)' }}
                    cursor={{ fill: 'var(--color-border)', fillOpacity: 0.25 }}
                    formatter={(val) => formatRupiah(Number(val ?? 0))}
                  />
                  <Bar
                    dataKey="masuk"
                    name={isEn ? 'Income' : 'Pemasukan'}
                    fill="#16A34A"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="keluar"
                    name={isEn ? 'Expenses' : 'Pengeluaran'}
                    fill="#E11D48"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              ) : (
                <LineChart data={incomeExpenseData}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text)' }}
                    formatter={(val) => formatRupiah(Number(val ?? 0))}
                  />
                  <Line
                    type="monotone"
                    dataKey="masuk"
                    name={isEn ? 'Income' : 'Pemasukan'}
                    stroke="#16A34A"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="keluar"
                    name={isEn ? 'Expenses' : 'Pengeluaran'}
                    stroke="#E11D48"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        {/* Grafik 2: Pengeluaran per Kategori (interaktif ala Wallet) */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
          <h2 className="text-base font-bold">
            {isEn ? 'Expenses by Category' : 'Pengeluaran per Kategori'}
          </h2>
          {categorySlices.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--color-text-muted)]">
              {isEn ? 'No expenses in this period.' : 'Belum ada pengeluaran di periode ini.'}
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
                      outerRadius={activeSlice ? 96 : 90}
                      paddingAngle={2}
                      onClick={(entry) => {
                        if (entry?.name) toggleSlice(String(entry.name));
                      }}
                    >
                      {categorySlices.map((slice) => {
                        const isSelected = activeSlice?.name === slice.name;
                        const dimmed = activeSlice !== null && !isSelected;
                        return (
                          <Cell
                            key={slice.name}
                            fill={slice.color}
                            fillOpacity={dimmed ? 0.3 : 1}
                            stroke={isSelected ? 'var(--color-text)' : 'var(--color-card)'}
                            strokeWidth={isSelected ? 3 : 1.5}
                            className="cursor-pointer"
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      wrapperStyle={{ zIndex: 30 }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0]?.payload as { name: string; value: number; color: string } | undefined;
                        if (!item) return null;
                        return (
                          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs font-semibold shadow-lg">
                            <span style={{ color: item.color }}>
                              {item.name} : {formatRupiah(item.value)}
                            </span>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                  <span className="text-[11px] font-medium text-[var(--color-text-muted)] truncate max-w-[115px]">
                    {activeSlice ? activeSlice.name : 'Total'}
                  </span>
                  <span className="text-sm sm:text-base font-bold tabular-nums">
                    {formatRupiah(activeSlice ? activeSlice.value : summary.totalKeluar)}
                  </span>
                  {activeSlice && (
                    <span className="text-[11px] font-semibold text-[var(--color-primary)] tabular-nums">
                      {activeSlice.percent}%
                    </span>
                  )}
                </div>
              </div>

              <ul className="divide-y divide-[var(--color-border)] text-xs">
                {categorySlices.map((s) => {
                  const isSelected = activeSlice?.name === s.name;
                  return (
                    <li key={s.name}>
                      <button
                        type="button"
                        data-donut-item="true"
                        onClick={() => toggleSlice(s.name)}
                        className={`w-full flex items-center justify-between gap-3 py-2 px-2 rounded-lg transition-colors cursor-pointer ${
                          isSelected ? 'bg-[var(--color-primary)]/10' : 'hover:bg-[var(--color-bg)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`h-3 w-3 rounded-full shrink-0 transition-transform ${
                              isSelected ? 'scale-125' : ''
                            }`}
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
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Grafik 3: Rata-rata Pengeluaran Harian */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                {isEn ? 'Daily Average Expense' : 'Rata-rata Pengeluaran Harian'}
              </h2>
              <p className="text-xs font-semibold tabular-nums text-[var(--color-text-muted)]">
                {isEn ? 'Avg:' : 'Rata-rata:'}{' '}
                <span className="text-[var(--color-expense)] font-bold">
                  {formatRupiah(dailyExpenseAvg.average)}
                </span>{' '}
                / {isEn ? 'day' : 'hari'}
              </p>
            </div>
            <ChartModeToggle mode={dailyAvgChartMode} onChange={setDailyAvgChartMode} isEn={isEn} />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {dailyAvgChartMode === 'bar' ? (
                <BarChart data={dailyExpenseAvg.points}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text)' }}
                    cursor={{ fill: 'var(--color-border)', fillOpacity: 0.25 }}
                    formatter={(val) => formatRupiah(Number(val ?? 0))}
                  />
                  <Bar
                    dataKey="keluar"
                    name={isEn ? 'Expenses' : 'Pengeluaran'}
                    fill="#E11D48"
                    radius={[4, 4, 0, 0]}
                  />
                  {dailyExpenseAvg.average > 0 && (
                    <ReferenceLine
                      y={dailyExpenseAvg.average}
                      stroke="#F59E0B"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                    />
                  )}
                </BarChart>
              ) : (
                <LineChart data={dailyExpenseAvg.points}>
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--color-text)' }}
                    formatter={(val) => formatRupiah(Number(val ?? 0))}
                  />
                  <Line
                    type="monotone"
                    dataKey="keluar"
                    name={isEn ? 'Expenses' : 'Pengeluaran'}
                    stroke="#E11D48"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  {dailyExpenseAvg.average > 0 && (
                    <ReferenceLine
                      y={dailyExpenseAvg.average}
                      stroke="#F59E0B"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                    />
                  )}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        {/* Grafik 4: Tren Saldo */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold">{isEn ? 'Balance Trend' : 'Tren Saldo'}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {isEn ? 'Cumulative net cash flow over time' : 'Perkembangan akumulasi kas bersih'}
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={balanceTrendData}>
                <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
                <YAxis tick={{ fontSize: 11 }} width={78} tickFormatter={formatAxisNumber} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  itemStyle={{ color: 'var(--color-text)' }}
                  formatter={(val) => formatRupiah(Number(val ?? 0))}
                />
                <Line
                  type="monotone"
                  dataKey="saldo"
                  name={isEn ? 'Net Balance' : 'Saldo Bersih'}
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
          <h2 className="text-base font-bold">
            {isEn ? 'Recent Transactions' : 'Transaksi Terbaru'}
          </h2>
          <Link
            href="/harian/transaksi"
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
          >
            {isEn ? 'View all' : 'Lihat semua'}
          </Link>
        </div>

        {recentTxs.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {isEn ? 'No transactions yet.' : 'Belum ada transaksi.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {recentTxs.map((tx) => {
              const cat = tx.category_id ? categoryMap.get(tx.category_id) : undefined;
              const catName = cat?.nama || (isEn ? 'Uncategorized' : 'Tanpa Kategori');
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
                        {tx.metode ? ` · ${tx.metode}` : ''}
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
