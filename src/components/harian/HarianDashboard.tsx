'use client';

import { useEffect, useMemo, useState } from 'react';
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
  buildCategoryBreakdown,
  buildDailyExpenseWithAverage,
  buildExpenseByCategory,
  buildIncomeExpenseSeries,
  calculatePeriodSummary,
  formatAxisNumber,
  formatFullDateId,
  formatRupiah,
  getPeriodRange,
  getTodayWib,
  type CategoryKind,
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

const AXIS_LINE_STYLE = { stroke: 'var(--color-border)' } as const;
const AXIS_TICK_STYLE = { fontSize: 11, fill: 'var(--color-text-muted)' } as const;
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
  const [breakdownKind, setBreakdownKind] = useState<CategoryKind>('keluar');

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

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(transactions, categories, range.start, range.end, breakdownKind),
    [transactions, categories, range, breakdownKind]
  );

  function toggleSlice(name: string) {
    setSelectedSliceName((prev) => (prev === name ? null : name));
  }

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Kartu Utama: Header + Filter Periode + 3 Tile Ringkasan */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold">{isEn ? 'Personal Summary' : 'Ringkasan Harian'}</h1>
            <p className="text-xs text-[var(--color-text-muted)]">
              {periodOptions.find((o) => o.value === preset)?.label} ({formatFullDateId(range.start)} s/d{' '}
              {formatFullDateId(range.end)})
            </p>
          </div>

          <div className="w-full max-w-full lg:w-auto flex flex-col items-start lg:items-end gap-2 min-w-0">
            <div className="w-full max-w-full lg:w-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1 overflow-hidden">
              <div
                role="group"
                aria-label="Filter periode"
                className="flex w-full max-w-full items-center gap-1 overflow-x-auto no-scrollbar overscroll-x-contain"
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
                      className={`shrink-0 whitespace-nowrap inline-flex items-center justify-center min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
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
            </div>

            {preset === 'custom' && (
              <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2 w-full sm:w-auto">
                <div className="min-w-0 sm:w-40">
                  <DatePickerId
                    value={customStart}
                    onChange={setCustomStart}
                    ariaLabel="Tanggal mulai"
                    align="left"
                  />
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">s/d</span>
                <div className="min-w-0 sm:w-40">
                  <DatePickerId
                    value={customEnd}
                    onChange={setCustomEnd}
                    ariaLabel="Tanggal akhir"
                    align="right"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3 Tile Ringkasan (1 baris di HP & desktop tanpa garis tabel kaku) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-xl bg-[var(--color-bg)]/70 border border-[var(--color-border)]/60 px-2.5 py-2.5 sm:px-4 sm:py-3.5 space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
              <span className="sm:hidden">{isEn ? 'Income' : 'Pemasukan'}</span>
              <span className="hidden sm:inline">
                {isEn ? 'Income This Period' : 'Pemasukan Periode Ini'}
              </span>
            </p>
            <p className="text-xs sm:text-xl font-bold tabular-nums text-[var(--color-income)] truncate">
              + {formatRupiah(summary.totalMasuk)}
            </p>
          </div>

          <div className="rounded-xl bg-[var(--color-bg)]/70 border border-[var(--color-border)]/60 px-2.5 py-2.5 sm:px-4 sm:py-3.5 space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
              <span className="sm:hidden">{isEn ? 'Expenses' : 'Pengeluaran'}</span>
              <span className="hidden sm:inline">
                {isEn ? 'Expenses This Period' : 'Pengeluaran Periode Ini'}
              </span>
            </p>
            <p className="text-xs sm:text-xl font-bold tabular-nums text-[var(--color-expense)] truncate">
              − {formatRupiah(summary.totalKeluar)}
            </p>
          </div>

          <div className="rounded-xl bg-[var(--color-bg)]/70 border border-[var(--color-border)]/60 px-2.5 py-2.5 sm:px-4 sm:py-3.5 space-y-0.5 sm:space-y-1 min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
              <span className="sm:hidden">{isEn ? 'Daily Avg' : 'Rata-rata/hr'}</span>
              <span className="hidden sm:inline">
                {isEn ? 'Average Expense / day' : 'Rata-rata Pengeluaran / hari'}
              </span>
            </p>
            <p className="text-xs sm:text-xl font-bold tabular-nums text-[var(--color-text)] truncate">
              {formatRupiah(dailyExpenseAvg.average)}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Grafik Inti */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Grafik 1: Pemasukan vs Pengeluaran (urutan 3 di HP, 1 di desktop) */}
        <section className="order-3 lg:order-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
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
                  <XAxis
                    dataKey="label"
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), locale)}
                  />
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
                  <XAxis
                    dataKey="label"
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), locale)}
                  />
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

        {/* Grafik 2: Pengeluaran per Kategori (urutan 1 di HP, 2 di desktop) */}
        <section className="order-1 lg:order-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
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

        {/* Grafik 3: Rata-rata Pengeluaran Harian (urutan 2 di HP, 3 di desktop) */}
        <section className="order-2 lg:order-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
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
                  <XAxis
                    dataKey="label"
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), locale)}
                  />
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
                      label={{
                        value: formatRupiah(dailyExpenseAvg.average),
                        position: 'insideTopRight',
                        fill: '#F59E0B',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  )}
                </BarChart>
              ) : (
                <LineChart data={dailyExpenseAvg.points}>
                  <XAxis
                    dataKey="label"
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={AXIS_LINE_STYLE}
                    tickLine={false}
                    tick={AXIS_TICK_STYLE}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), locale)}
                  />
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
                      label={{
                        value: formatRupiah(dailyExpenseAvg.average),
                        position: 'insideTopRight',
                        fill: '#F59E0B',
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  )}
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        {/* Grafik 4: Tren Saldo (urutan 4 di HP & desktop) */}
        <section className="order-4 lg:order-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold">{isEn ? 'Balance Trend' : 'Tren Saldo'}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {isEn ? 'Cumulative net cash flow over time' : 'Perkembangan akumulasi kas bersih'}
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={balanceTrendData}>
                <XAxis
                  dataKey="label"
                  axisLine={AXIS_LINE_STYLE}
                  tickLine={false}
                  tick={AXIS_TICK_STYLE}
                  minTickGap={28}
                />
                <YAxis
                  axisLine={AXIS_LINE_STYLE}
                  tickLine={false}
                  tick={AXIS_TICK_STYLE}
                  width={46}
                  tickFormatter={(v) => formatAxisNumber(Number(v), locale)}
                />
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

      {/* Total per Kategori (Filter Pengeluaran / Pemasukan) */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">
            {isEn ? 'Total by Category' : 'Total per Kategori'}
          </h2>
          <div
            role="group"
            aria-label={isEn ? 'Category breakdown type' : 'Filter jenis kategori'}
            className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-0.5"
          >
            {(
              [
                { value: 'keluar', label: isEn ? 'Expenses' : 'Pengeluaran' },
                { value: 'masuk', label: isEn ? 'Income' : 'Pemasukan' },
              ] as const
            ).map((opt) => {
              const active = breakdownKind === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBreakdownKind(opt.value)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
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
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {breakdownKind === 'keluar'
              ? isEn
                ? 'No expenses in this period.'
                : 'Belum ada pengeluaran di periode ini.'
              : isEn
                ? 'No income in this period.'
                : 'Belum ada pemasukan di periode ini.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {categoryBreakdown.map((item, idx) => {
              const amountColor =
                breakdownKind === 'masuk'
                  ? 'text-[var(--color-income)]'
                  : 'text-[var(--color-expense)]';
              const displayName =
                item.id === '__uncategorized__' && isEn ? 'Uncategorized' : item.name;

              return (
                <li key={item.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-center text-xs font-bold tabular-nums text-[var(--color-text-muted)] shrink-0">
                        {idx + 1}
                      </span>
                      <span
                        className="h-8 w-8 shrink-0 rounded-xl inline-flex items-center justify-center text-white"
                        style={{ backgroundColor: item.color }}
                      >
                        <CategoryIcon name={item.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{displayName}</p>
                        <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                          {item.count}{' '}
                          {isEn
                            ? item.count === 1
                              ? 'transaction'
                              : 'transactions'
                            : 'transaksi'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className={`text-sm font-bold ${amountColor}`}>
                        {formatRupiah(item.value)}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
                        {item.percent}%
                      </p>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[var(--color-bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(2, item.percent))}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
