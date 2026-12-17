'use client';

import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Search, Trash2 } from 'lucide-react';
import {
  calculatePeriodSummary,
  formatMonthYearId,
  formatRupiah,
  formatShortDateId,
  getTodayWib,
  SHORT_MONTHS_ID,
} from '@/lib/harian/calculations';
import { CategoryIcon } from '@/lib/harian/category-icons';
import { useHarian } from '@/components/harian/HarianProvider';

function shiftMonth(yyyyMm: string, delta: number): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function TransaksiHarianPage() {
  const { transactions, categories, removeTransaction } = useHarian();
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayWib().slice(0, 7));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(getTodayWib().slice(0, 4)));
  const [search, setSearch] = useState('');

  const [selectedYear, selectedMonthNum] = selectedMonth.split('-').map(Number);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthStart = `${selectedMonth}-01`;
  const monthEnd = `${selectedMonth}-31`;

  const monthSummary = useMemo(
    () => calculatePeriodSummary(transactions, monthStart, monthEnd),
    [transactions, monthStart, monthEnd]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!tx.tanggal.startsWith(selectedMonth)) return false;
      if (!q) return true;
      const cName = (tx.category_id ? categoryMap.get(tx.category_id)?.nama ?? '' : '').toLowerCase();
      return tx.catatan.toLowerCase().includes(q) || cName.includes(q);
    });
  }, [transactions, selectedMonth, search, categoryMap]);

  return (
    <div className="space-y-6">
      {/* Header & Pemilih Bulan+Tahun Gabungan (Bahasa Indonesia) */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Transaksi Harian</h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Catatan pemasukan dan pengeluaran bulan {formatMonthYearId(selectedMonth)}
          </p>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = shiftMonth(selectedMonth, -1);
              setSelectedMonth(next);
              setPickerYear(Number(next.slice(0, 4)));
            }}
            aria-label="Bulan sebelumnya"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPickerYear(selectedYear);
              setPickerOpen((o) => !o);
            }}
            aria-expanded={pickerOpen}
            aria-label="Pilih bulan dan tahun"
            className="min-h-[40px] min-w-[164px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold hover:border-[var(--color-primary)] cursor-pointer"
          >
            <Calendar className="h-4 w-4 text-[var(--color-primary)]" />
            <span>{formatMonthYearId(selectedMonth)}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = shiftMonth(selectedMonth, 1);
              setSelectedMonth(next);
              setPickerYear(Number(next.slice(0, 4)));
            }}
            aria-label="Bulan berikutnya"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {pickerOpen && (
            <div
              role="dialog"
              aria-label="Atur bulan dan tahun"
              className="absolute right-0 top-12 z-40 w-64 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  aria-label="Tahun sebelumnya"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold tabular-nums">{pickerYear}</span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  aria-label="Tahun berikutnya"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] hover:border-[var(--color-primary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SHORT_MONTHS_ID.map((mName, idx) => {
                  const mNum = idx + 1;
                  const isActive = pickerYear === selectedYear && mNum === selectedMonthNum;
                  return (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(`${pickerYear}-${String(mNum).padStart(2, '0')}`);
                        setPickerOpen(false);
                      }}
                      className={`min-h-[36px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'bg-[var(--color-bg)] text-[var(--color-text)] hover:border hover:border-[var(--color-primary)]'
                      }`}
                    >
                      {mName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ringkasan Bulanan (Pemasukan & Pengeluaran) */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Pemasukan · {formatMonthYearId(selectedMonth)}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-income)]">
            + {formatRupiah(monthSummary.totalMasuk)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Pengeluaran · {formatMonthYearId(selectedMonth)}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--color-expense)]">
            − {formatRupiah(monthSummary.totalKeluar)}
          </p>
        </div>
      </div>

      {/* Pencarian & Daftar Transaksi Bulan Ini */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Cari catatan atau kategori di ${formatMonthYearId(selectedMonth)}...`}
            className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-10 pr-3.5 text-sm"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center">
            <p className="text-sm font-medium">
              Belum ada catatan di {formatMonthYearId(selectedMonth)}.
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Tekan tombol <strong>+ Catat</strong> di kanan atas untuk menambahkan transaksi.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)]">
            {filtered.map((tx) => {
              const cat = tx.category_id ? categoryMap.get(tx.category_id) : undefined;
              const catName = cat?.nama || 'Tanpa Kategori';
              const catColor = cat?.warna ?? '#0F766E';
              const prefix = tx.jenis === 'masuk' ? '+' : '−';
              const amountColor =
                tx.jenis === 'masuk'
                  ? 'text-[var(--color-income)]'
                  : 'text-[var(--color-expense)]';

              return (
                <div key={tx.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-9 w-9 shrink-0 rounded-xl inline-flex items-center justify-center text-white"
                      style={{ backgroundColor: catColor }}
                    >
                      <CategoryIcon name={cat?.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{catName}</p>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">
                        {formatShortDateId(tx.tanggal)}
                        {tx.catatan ? ` · ${tx.catatan}` : ''}
                      </p>
                    </div>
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
    </div>
  );
}
