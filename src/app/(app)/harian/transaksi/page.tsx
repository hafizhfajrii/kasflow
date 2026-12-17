'use client';

import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { formatRupiah, getPeriodRange } from '@/lib/harian/calculations';
import { useHarian } from '@/components/harian/HarianProvider';

type PeriodFilter = 'all' | 'today' | 'week' | 'month' | 'year';

export default function TransaksiHarianPage() {
  const { transactions, categories, removeTransaction } = useHarian();
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('month');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.nama])), [categories]);

  const filtered = useMemo(() => {
    const range = period === 'all' ? null : getPeriodRange(period);
    const q = search.trim().toLowerCase();

    return transactions.filter((tx) => {
      if (range && (tx.tanggal < range.start || tx.tanggal > range.end)) return false;
      if (!q) return true;
      const cName = (tx.category_id ? categoryMap.get(tx.category_id) ?? '' : '').toLowerCase();
      return tx.catatan.toLowerCase().includes(q) || cName.includes(q);
    });
  }, [transactions, period, search, categoryMap]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Transaksi Harian</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Riwayat pemasukan dan pengeluaran pribadi Anda.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari catatan atau kategori..."
            className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-10 pr-3.5 text-sm"
          />
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
          className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 text-sm"
        >
          <option value="today">Hari ini</option>
          <option value="week">Minggu ini</option>
          <option value="month">Bulan ini</option>
          <option value="year">Tahun ini</option>
          <option value="all">Semua</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center">
          <p className="text-sm font-medium">Belum ada transaksi di periode ini.</p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Tekan tombol <strong>+ Catat</strong> di kanan atas untuk mencatat transaksi baru.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)]">
          {filtered.map((tx) => {
            const catName =
              (tx.category_id && categoryMap.get(tx.category_id)) || 'Tanpa Kategori';
            const prefix = tx.jenis === 'masuk' ? '+' : '−';
            const amountColor =
              tx.jenis === 'masuk'
                ? 'text-[var(--color-income)]'
                : 'text-[var(--color-expense)]';

            return (
              <div key={tx.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{catName}</p>
                  <p className="text-xs text-[var(--color-text-muted)] truncate">
                    {tx.tanggal}
                    {tx.catatan ? ` · ${tx.catatan}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-sm font-bold tabular-nums ${amountColor}`}>
                    {prefix} {formatRupiah(tx.nominal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeTransaction(tx.id)}
                    aria-label="Hapus transaksi"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-expense)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
