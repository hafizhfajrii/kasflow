'use client';

import { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { formatRupiah, getPeriodRange } from '@/lib/harian/calculations';
import { aggregateBisnisPeriod, getSafeBisnisReport } from '@/lib/bisnis/reports';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function LaporanBisnisPage() {
  const { business, sales, expenses, stockMovements, initialCash, currentMember } = useBisnis();
  const [preset, setPreset] = useState<'month' | 'last_month' | 'year'>('month');

  const range = useMemo(() => getPeriodRange(preset), [preset]);
  const raw = useMemo(
    () => aggregateBisnisPeriod(sales, expenses, stockMovements, range.start, range.end, initialCash),
    [sales, expenses, stockMovements, range, initialCash]
  );
  const safe = useMemo(
    () => getSafeBisnisReport(raw, currentMember.sensitive),
    [raw, currentMember.sensitive]
  );

  if (!business) {
    return <p className="text-sm text-[var(--color-text-muted)]">Buat usaha terlebih dahulu di Kelola Usaha.</p>;
  }

  const renderVal = (val: number | null) =>
    val === null ? (
      <span className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
        <Lock className="h-3 w-3" /> Tersembunyi
      </span>
    ) : (
      <span className="font-bold tabular-nums">{formatRupiah(val)}</span>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Laporan Keuangan</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Laba Rugi dan Arus Kas ditampilkan berdampingan ({range.start} s/d {range.end}).
          </p>
        </div>

        <select
          value={preset}
          onChange={(e) => setPreset(e.target.value as 'month' | 'last_month' | 'year')}
          className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 text-sm"
        >
          <option value="month">Bulan Ini</option>
          <option value="last_month">Bulan Lalu</option>
          <option value="year">Tahun Ini</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Laba Rugi */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <h2 className="text-base font-bold">Laba Rugi</h2>
          <div className="divide-y divide-[var(--color-border)] text-sm">
            <div className="py-2 flex justify-between"><span>Penjualan (Omzet)</span>{renderVal(safe.omzet)}</div>
            <div className="py-2 flex justify-between"><span>HPP</span>{renderVal(safe.hpp)}</div>
            <div className="py-2 flex justify-between"><span>Laba Kotor</span>{renderVal(safe.labaKotor)}</div>
            <div className="py-2 flex justify-between"><span>Biaya Operasional</span>{renderVal(safe.biayaOperasional)}</div>
            <div className="py-2.5 flex justify-between text-base">
              <span className="font-bold">Laba Bersih</span>
              {renderVal(safe.labaBersih)}
            </div>
          </div>
        </section>

        {/* Arus Kas */}
        <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
          <h2 className="text-base font-bold">Arus Kas</h2>
          <div className="divide-y divide-[var(--color-border)] text-sm">
            <div className="py-2 flex justify-between"><span>Kas Masuk (Penjualan Lunas)</span>{renderVal(safe.kasMasuk)}</div>
            <div className="py-2 flex justify-between"><span>Kas Keluar (Operasional + Stok/Bahan)</span>{renderVal(safe.kasKeluar)}</div>
            <div className="py-2 flex justify-between"><span>Kas Bersih Periode Ini</span>{renderVal(safe.kasBersih)}</div>
            <div className="py-2.5 flex justify-between text-base">
              <span className="font-bold">Saldo Kas Akhir</span>
              {renderVal(safe.saldoKas)}
            </div>
          </div>
        </section>
      </div>

      {/* Rekonsiliasi Laba vs Kas */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-xs text-[var(--color-text-muted)] space-y-1">
        <p className="font-semibold text-[var(--color-text)]">Mengapa Laba bisa berbeda dari Kas?</p>
        <p>
          Laba dihitung dari penjualan dikurangi HPP produk terjual dan biaya operasional, sedangkan Kas dihitung dari uang tunai yang benar-benar masuk/keluar. Saat ini terdapat piutang belum dibayar sebesar{' '}
          <strong className="text-[var(--color-text)] tabular-nums">{formatRupiah(safe.piutangBelumLunas)}</strong>{' '}
          serta pembelian stok/bahan yang memengaruhi kas.
        </p>
      </div>
    </div>
  );
}
