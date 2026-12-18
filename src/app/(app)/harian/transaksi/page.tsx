'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Calendar, ChevronLeft, ChevronRight, Eye, EyeOff, Search, SlidersHorizontal } from 'lucide-react';
import {
  buildDailyExpenseWithAverage,
  calculatePeriodSummary,
  formatFullDateId,
  formatMonthYearId,
  formatRupiah,
  formatShortDateId,
  getTodayWib,
  SHORT_MONTHS_ID,
  type HarianTransaction,
} from '@/lib/harian/calculations';
import { CategoryIcon, PaymentMethodBadge } from '@/lib/harian/category-icons';
import { useLanguage } from '@/lib/i18n/language';
import { SelectId } from '@/components/ui/SelectId';
import { useHarian } from '@/components/harian/HarianProvider';
import { QuickRecordModal } from '@/components/harian/QuickRecordModal';

function shiftMonth(yyyyMm: string, delta: number): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function shiftDay(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function formatDateGroupLabel(
  isoDate: string,
  todayStr: string,
  yesterdayStr: string,
  isEn: boolean
): string {
  if (isoDate === todayStr) return isEn ? 'Today' : 'Hari Ini';
  if (isoDate === yesterdayStr) return isEn ? 'Yesterday' : 'Kemarin';
  return formatFullDateId(isoDate);
}

export default function TransaksiHarianPage() {
  const pathname = usePathname();
  const locale = useLanguage();
  const isEn = locale === 'en';
  const monthPickerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const { transactions, categories } = useHarian();
  const [selectedMonth, setSelectedMonth] = useState(() => getTodayWib().slice(0, 7));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(getTodayWib().slice(0, 4)));
  const [search, setSearch] = useState('');
  const [filterJenis, setFilterJenis] = useState<'all' | 'masuk' | 'keluar'>('all');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'highest' | 'lowest'>('latest');
  const [filterOpen, setFilterOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<HarianTransaction | null>(null);
  const [hideAmounts, setHideAmounts] = useState(false);

  function displayAmount(amount: number, prefix = ''): string {
    const p = prefix ? `${prefix} ` : '';
    return hideAmounts ? `${p}Rp ••••••` : `${p}${formatRupiah(amount)}`;
  }

  useEffect(() => {
    if (!pickerOpen && !filterOpen) return;
    function handleMouseDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a, nav')) return;
      if (pickerOpen && monthPickerRef.current && !monthPickerRef.current.contains(target)) {
        setPickerOpen(false);
      }
      if (filterOpen && filterRef.current && !filterRef.current.contains(target)) {
        setFilterOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPickerOpen(false);
        setFilterOpen(false);
      }
    }
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pickerOpen, filterOpen]);

  useEffect(() => {
    queueMicrotask(() => {
      setPickerOpen(false);
      setFilterOpen(false);
    });
  }, [pathname]);

  const activeFilterCount =
    (filterJenis !== 'all' ? 1 : 0) +
    (filterCategoryId !== 'all' ? 1 : 0) +
    (sortBy !== 'latest' ? 1 : 0);

  const [selectedYear, selectedMonthNum] = selectedMonth.split('-').map(Number);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const monthStart = `${selectedMonth}-01`;
  const monthEnd = `${selectedMonth}-31`;
  const monthEndExact = `${selectedMonth}-${String(
    new Date(Date.UTC(selectedYear, selectedMonthNum, 0)).getUTCDate()
  ).padStart(2, '0')}`;
  const todayStr = getTodayWib();

  const monthSummary = useMemo(
    () => calculatePeriodSummary(transactions, monthStart, monthEnd),
    [transactions, monthStart, monthEnd]
  );

  const todayExpenses = useMemo(
    () => calculatePeriodSummary(transactions, todayStr, todayStr).totalKeluar,
    [transactions, todayStr]
  );

  const monthDailyAvg = useMemo(
    () => buildDailyExpenseWithAverage(transactions, monthStart, monthEndExact, todayStr),
    [transactions, monthStart, monthEndExact, todayStr]
  );

  const filterCategoryOptions = useMemo(() => {
    if (filterJenis === 'all') return categories;
    return categories.filter((c) => c.jenis === filterJenis);
  }, [categories, filterJenis]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (!tx.tanggal.startsWith(selectedMonth)) return false;
      if (filterJenis !== 'all' && tx.jenis !== filterJenis) return false;
      if (filterCategoryId !== 'all' && tx.category_id !== filterCategoryId) return false;
      if (!q) return true;
      const cName = (tx.category_id ? categoryMap.get(tx.category_id)?.nama ?? '' : '').toLowerCase();
      const metodeStr = (tx.metode ?? '').toLowerCase();
      return (
        tx.catatan.toLowerCase().includes(q) ||
        cName.includes(q) ||
        metodeStr.includes(q)
      );
    });

    if (sortBy === 'highest') {
      return [...list].sort((a, b) => b.nominal - a.nominal);
    }
    if (sortBy === 'lowest') {
      return [...list].sort((a, b) => a.nominal - b.nominal);
    }
    return [...list].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [transactions, selectedMonth, filterJenis, filterCategoryId, sortBy, search, categoryMap]);

  const dateGroups = useMemo(() => {
    if (sortBy !== 'latest') return [];
    const groups = new Map<string, HarianTransaction[]>();
    for (const tx of filtered) {
      const list = groups.get(tx.tanggal) ?? [];
      list.push(tx);
      groups.set(tx.tanggal, list);
    }
    return Array.from(groups.entries());
  }, [filtered, sortBy]);

  return (
    <div className="space-y-6">
      {/* Kartu Utama: Header + Pemilih Bulan + 4 Metrik Modern */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold">{isEn ? 'Transactions' : 'Transaksi Harian'}</h1>
            <button
              type="button"
              onClick={() => setHideAmounts((v) => !v)}
              aria-label={
                hideAmounts
                  ? isEn
                    ? 'Show amounts'
                    : 'Tampilkan nominal'
                  : isEn
                    ? 'Hide amounts'
                    : 'Sembunyikan nominal'
              }
              aria-pressed={hideAmounts}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              {hideAmounts ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div ref={monthPickerRef} className="relative flex items-center justify-between sm:justify-end gap-1.5">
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
              className="flex-1 sm:flex-initial min-h-[40px] sm:min-w-[164px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold hover:border-[var(--color-primary)] cursor-pointer"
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
                className="absolute right-0 top-12 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-xl space-y-3"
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

        {/* 4 Angka Ringkasan: 2 baris dipisah garis atas-bawah di HP, sejajar tanpa kotak di desktop */}
        <div className="border-t border-[var(--color-border)]/70 pt-3 divide-y divide-[var(--color-border)]/60 lg:divide-y-0 lg:grid lg:grid-cols-2 lg:gap-6">
          <div className="pb-2.5 lg:pb-0 grid grid-cols-2 gap-4">
            <div className="order-2 lg:order-1 min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
                {isEn ? 'Income' : 'Pemasukan'}
              </p>
              <p className="mt-0.5 text-sm sm:text-lg font-bold tabular-nums text-[var(--color-income)] truncate">
                {displayAmount(monthSummary.totalMasuk, '+')}
              </p>
            </div>

            <div className="order-1 lg:order-2 min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
                {isEn ? 'Expenses' : 'Pengeluaran'}
              </p>
              <p className="mt-0.5 text-sm sm:text-lg font-bold tabular-nums text-[var(--color-expense)] truncate">
                {displayAmount(monthSummary.totalKeluar, '−')}
              </p>
            </div>
          </div>

          <div className="pt-2.5 lg:pt-0 grid grid-cols-2 gap-4">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
                {isEn ? 'Today Expenses' : 'Pengeluaran Hari Ini'}
              </p>
              <p className="mt-0.5 text-sm sm:text-lg font-bold tabular-nums text-[var(--color-expense)] truncate">
                {displayAmount(todayExpenses, '−')}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-[var(--color-text-muted)] truncate">
                {isEn ? 'Daily Avg' : 'Rata-rata/hr'}
              </p>
              <p className="mt-0.5 text-sm sm:text-lg font-bold tabular-nums text-[var(--color-text)] truncate">
                {displayAmount(monthDailyAvg.average)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Pencarian & Tombol Filter */}
      <div className="space-y-3">
        <div ref={filterRef} className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--color-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? `Search notes or category in ${formatMonthYearId(selectedMonth)}...`
                  : `Cari catatan atau kategori di ${formatMonthYearId(selectedMonth)}...`
              }
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-10 pr-3.5 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
              filterOpen || activeFilterCount > 0
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{isEn ? 'Filter' : 'Filter'}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {filterOpen && (
            <div
              role="dialog"
              aria-label="Opsi filter transaksi"
              className="absolute right-0 top-12 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-xl space-y-3.5"
            >
              <div>
                <p className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
                  {isEn ? 'Type' : 'Jenis'}
                </p>
                <SelectId
                  compact
                  value={filterJenis}
                  onChange={(v) => {
                    setFilterJenis(v as 'all' | 'masuk' | 'keluar');
                    setFilterCategoryId('all');
                  }}
                  ariaLabel={isEn ? 'Type' : 'Jenis'}
                  options={[
                    { value: 'all', label: isEn ? 'All Types' : 'Semua Jenis' },
                    { value: 'keluar', label: isEn ? 'Expenses' : 'Pengeluaran' },
                    { value: 'masuk', label: isEn ? 'Income' : 'Pemasukan' },
                  ]}
                />
              </div>

              <div>
                <p className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
                  {isEn ? 'Category' : 'Kategori'}
                </p>
                <SelectId
                  compact
                  value={filterCategoryId}
                  onChange={setFilterCategoryId}
                  ariaLabel={isEn ? 'Category' : 'Kategori'}
                  options={[
                    { value: 'all', label: isEn ? 'All Categories' : 'Semua Kategori' },
                    ...filterCategoryOptions.map((c) => ({
                      value: c.id,
                      label: c.nama,
                      color: c.warna ?? '#0F766E',
                      icon: <CategoryIcon name={c.icon} className="h-3 w-3" />,
                    })),
                  ]}
                />
              </div>

              <div>
                <p className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">
                  {isEn ? 'Sort by' : 'Urutkan'}
                </p>
                <SelectId
                  compact
                  value={sortBy}
                  onChange={(v) => setSortBy(v as 'latest' | 'highest' | 'lowest')}
                  ariaLabel={isEn ? 'Sort by' : 'Urutkan'}
                  options={[
                    { value: 'latest', label: isEn ? 'Latest' : 'Terbaru' },
                    { value: 'highest', label: isEn ? 'Highest Amount' : 'Nominal Terbesar' },
                    { value: 'lowest', label: isEn ? 'Lowest Amount' : 'Nominal Terkecil' },
                  ]}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setFilterJenis('all');
                    setFilterCategoryId('all');
                    setSortBy('latest');
                  }}
                  className="text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-expense)] cursor-pointer"
                >
                  {isEn ? 'Reset Filters' : 'Reset Filter'}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  className="min-h-[36px] rounded-xl bg-[var(--color-primary)] px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  {isEn ? 'Apply' : 'Terapkan'}
                </button>
              </div>
            </div>
          )}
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
        ) : (() => {
          function renderRow(tx: HarianTransaction, includeDate: boolean) {
            const cat = tx.category_id ? categoryMap.get(tx.category_id) : undefined;
            const catName = cat?.nama || (isEn ? 'Uncategorized' : 'Tanpa Kategori');
            const catColor = cat?.warna ?? '#0F766E';
            const prefix = tx.jenis === 'masuk' ? '+' : '−';
            const amountColor =
              tx.jenis === 'masuk'
                ? 'text-[var(--color-income)]'
                : 'text-[var(--color-expense)]';
            const subtitleParts = [
              includeDate ? formatShortDateId(tx.tanggal) : '',
              tx.catatan ?? '',
            ].filter(Boolean);

            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => setEditingTx(tx)}
                className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-[var(--color-bg)]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-9 w-9 shrink-0 rounded-xl inline-flex items-center justify-center text-white"
                    style={{ backgroundColor: catColor }}
                  >
                    <CategoryIcon name={cat?.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <p className="text-sm font-semibold truncate">{catName}</p>
                      <PaymentMethodBadge metode={tx.metode} />
                    </div>
                    {subtitleParts.length > 0 && (
                      <p className="text-xs text-[var(--color-text-muted)] truncate">
                        {subtitleParts.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <span className={`text-sm font-bold tabular-nums shrink-0 ${amountColor}`}>
                  {displayAmount(tx.nominal, prefix)}
                </span>
              </button>
            );
          }

          if (sortBy !== 'latest') {
            return (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)] overflow-hidden">
                {filtered.map((tx) => renderRow(tx, true))}
              </div>
            );
          }

          const yesterdayStr = shiftDay(todayStr, -1);

          return (
            <div className="space-y-4">
              {dateGroups.map(([dateKey, items]) => (
                <div key={dateKey} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                      <span>{formatDateGroupLabel(dateKey, todayStr, yesterdayStr, isEn)}</span>
                    </h3>
                    <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                      {items.length} {isEn ? (items.length === 1 ? 'item' : 'items') : 'catatan'}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)] overflow-hidden">
                    {items.map((tx) => renderRow(tx, false))}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      <QuickRecordModal
        open={editingTx !== null}
        onClose={() => setEditingTx(null)}
        editingTransaction={editingTx}
      />
    </div>
  );
}
