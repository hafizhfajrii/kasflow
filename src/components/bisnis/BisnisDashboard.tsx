'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Lock } from 'lucide-react';
import { formatAxisNumber, formatFullDateId, formatRupiah, getPeriodRange, getTodayWib } from '@/lib/harian/calculations';
import {
  aggregateBisnisPeriod,
  buildBisnisCharts,
  getSafeBisnisReport,
} from '@/lib/bisnis/reports';
import { DatePickerId } from '@/components/ui/DatePickerId';
import { useBisnis } from './BisnisProvider';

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

export function BisnisDashboard() {
  const { business, products, sales, expenses, stockMovements, initialCash, currentMember } = useBisnis();
  const [preset, setPreset] = useState<PeriodPreset>('month');
  const [customStart, setCustomStart] = useState(getTodayWib().slice(0, 8) + '01');
  const [customEnd, setCustomEnd] = useState(getTodayWib());

  const range = useMemo(() => {
    if (preset === 'custom') {
      const start = customStart <= customEnd ? customStart : customEnd;
      const end = customStart <= customEnd ? customEnd : customStart;
      return { start, end };
    }
    return getPeriodRange(preset);
  }, [preset, customStart, customEnd]);

  const raw = useMemo(
    () => aggregateBisnisPeriod(sales, expenses, stockMovements, range.start, range.end, initialCash),
    [sales, expenses, stockMovements, range, initialCash]
  );

  const safe = useMemo(
    () => getSafeBisnisReport(raw, currentMember.sensitive),
    [raw, currentMember.sensitive]
  );

  const chartGranularity = preset === 'year' ? 'month' : 'day';

  const { series, topProducts } = useMemo(
    () => buildBisnisCharts(sales, expenses, range.start, range.end, chartGranularity),
    [sales, expenses, range, chartGranularity]
  );

  const lowStockItems = products.filter((p) => p.jenis === 'dagang' && p.stok_qty <= p.min_stok);

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold">{business?.nama}</h1>
          <p className="text-xs text-[var(--color-text-muted)] capitalize">
            Usaha {business?.jenis_usaha} · Peran: {currentMember.peran} · {formatFullDateId(range.start)} s/d {formatFullDateId(range.end)}
          </p>
        </div>

        <div className="flex flex-col items-start lg:items-end gap-2">
          <div
            role="group"
            aria-label="Filter periode bisnis"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = preset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPreset(opt.value)}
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

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div className="rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 px-4 py-3 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
            <span>
              <strong>Stok Menipis:</strong> {lowStockItems.map((p) => `${p.nama} (${p.stok_qty})`).join(', ')}
            </span>
          </div>
          <Link href="/bisnis/stok" className="font-semibold text-[var(--color-primary)] hover:underline shrink-0">
            Cek Stok
          </Link>
        </div>
      )}

      {/* 4 Kartu Angka */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Saldo Kas</p>
          {safe.saldoKas !== null ? (
            <p className="text-2xl font-bold tabular-nums">{formatRupiah(safe.saldoKas)}</p>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)] inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Tersembunyi</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Omzet Periode Ini</p>
          {safe.omzet !== null ? (
            <p className="text-2xl font-bold tabular-nums text-[var(--color-income)]">+ {formatRupiah(safe.omzet)}</p>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)] inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Tersembunyi</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Laba Bersih</p>
          {safe.labaBersih !== null ? (
            <p className={`text-2xl font-bold tabular-nums ${safe.labaBersih >= 0 ? 'text-[var(--color-income)]' : 'text-[var(--color-expense)]'}`}>
              {formatRupiah(safe.labaBersih)}
            </p>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)] inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" /> Tersembunyi</p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-1">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">Piutang Belum Lunas</p>
          <p className="text-2xl font-bold tabular-nums text-[var(--color-warning)]">
            {formatRupiah(safe.piutangBelumLunas)}
          </p>
        </div>
      </div>

      {/* 3 Grafik Inti Bisnis */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Grafik 1: Penjualan vs Biaya */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <h2 className="text-base font-bold">Penjualan vs Biaya</h2>
          {!currentMember.sensitive.see_revenue || !currentMember.sensitive.see_expenses || !currentMember.sensitive.see_hpp ? (
            <div className="h-56 flex items-center justify-center text-xs text-[var(--color-text-muted)] gap-1.5">
              <Lock className="h-4 w-4" /> Grafik disembunyikan sesuai izin staf.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), 'id')}
                  />
                  <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                  <Bar dataKey="penjualan" name="Penjualan" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="biaya" name="HPP & Biaya" fill="#E11D48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Grafik 2: Tren Laba Bersih */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <h2 className="text-base font-bold">Tren Laba Bersih</h2>
          {!currentMember.sensitive.see_profit_margin ? (
            <div className="h-56 flex items-center justify-center text-xs text-[var(--color-text-muted)] gap-1.5">
              <Lock className="h-4 w-4" /> Grafik laba disembunyikan sesuai izin staf.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                    minTickGap={28}
                  />
                  <YAxis
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                    width={46}
                    tickFormatter={(v) => formatAxisNumber(Number(v), 'id')}
                  />
                  <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                  <Line type="monotone" dataKey="laba" name="Laba Bersih" stroke="#0F766E" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Grafik 3: Produk Terlaris */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3 lg:col-span-2">
          <h2 className="text-base font-bold">Produk Terlaris (Maks. 5)</h2>
          {topProducts.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">Belum ada data penjualan produk di periode ini.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical">
                  <XAxis
                    type="number"
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                    tickFormatter={(v) => formatAxisNumber(Number(v), 'id')}
                  />
                  <YAxis
                    type="category"
                    dataKey="nama"
                    axisLine={{ stroke: 'var(--color-border)' }}
                    tickLine={false}
                    width={110}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                  />
                  <Tooltip formatter={(val) => formatRupiah(Number(val ?? 0))} />
                  <Bar dataKey="omzet" name="Omzet" fill="#0F766E" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
