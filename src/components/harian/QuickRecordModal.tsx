'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Calendar,
  Check,
  Coins,
  CreditCard,
  FileText,
  Landmark,
  MoreHorizontal,
  QrCode,
  Tags,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  getTodayWib,
  type CategoryKind,
  type HarianTransaction,
} from '@/lib/harian/calculations';
import { CategoryIcon } from '@/lib/harian/category-icons';
import { DatePickerId } from '@/components/ui/DatePickerId';
import { useLanguage } from '@/lib/i18n/language';
import { useHarianOptional } from './HarianProvider';

type QuickRecordModalProps = {
  open: boolean;
  onClose: () => void;
  editingTransaction?: HarianTransaction | null;
};

const QUICK_AMOUNTS = [
  { label: '+1k', value: 1_000 },
  { label: '+5k', value: 5_000 },
  { label: '+10k', value: 10_000 },
  { label: '+20k', value: 20_000 },
  { label: '+50k', value: 50_000 },
  { label: '+100k', value: 100_000 },
] as const;

const PAYMENT_METHODS = [
  { label: 'Cash', icon: Banknote },
  { label: 'QRIS / E-Wallet', icon: QrCode },
  { label: 'Transfer Bank', icon: Landmark },
  { label: 'Kartu', icon: CreditCard },
  { label: 'Lainnya', icon: MoreHorizontal },
] as const;

export function QuickRecordModal({
  open,
  onClose,
  editingTransaction = null,
}: QuickRecordModalProps) {
  const locale = useLanguage();
  const isEn = locale === 'en';
  const harian = useHarianOptional();
  const isEditing = Boolean(editingTransaction);
  const [step, setStep] = useState<'pick' | 'form'>(editingTransaction ? 'form' : 'pick');
  const [jenis, setJenis] = useState<CategoryKind>(
    editingTransaction?.jenis === 'masuk' ? 'masuk' : 'keluar'
  );
  const [nominalText, setNominalText] = useState(
    editingTransaction ? formatDigits(editingTransaction.nominal) : ''
  );
  const [categoryId, setCategoryId] = useState(editingTransaction?.category_id ?? '');
  const [metode, setMetode] = useState<string>(editingTransaction?.metode ?? 'Cash');
  const [tanggal, setTanggal] = useState(editingTransaction?.tanggal ?? getTodayWib());
  const [catatan, setCatatan] = useState(editingTransaction?.catatan ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (editingTransaction) {
      setStep('form');
      setJenis(editingTransaction.jenis === 'masuk' ? 'masuk' : 'keluar');
      setNominalText(formatDigits(editingTransaction.nominal));
      setCategoryId(editingTransaction.category_id ?? '');
      setMetode(editingTransaction.metode ?? 'Cash');
      setTanggal(editingTransaction.tanggal);
      setCatatan(editingTransaction.catatan ?? '');
    } else {
      setStep('pick');
      setNominalText('');
      setCatatan('');
      setTanggal(getTodayWib());
      setMetode('Cash');
    }
  }, [open, editingTransaction]);

  if (!open) return null;

  if (!harian) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih jenis catatan"
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      >
        <div className="w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold">Catat Transaksi</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-sm text-[var(--color-text-muted)]">
            Silakan buka halaman Ruang Harian untuk mencatat transaksi.
          </p>
        </div>
      </div>
    );
  }

  const filteredCategories = harian.categories.filter((c) => c.jenis === jenis);

  function resetAndClose() {
    setStep('pick');
    setNominalText('');
    setCatatan('');
    setError(null);
    setConfirmDelete(false);
    onClose();
  }

  function pickKind(kind: CategoryKind) {
    setJenis(kind);
    setError(null);
    setTanggal(getTodayWib());
    setMetode('Cash');
    const firstCat = harian?.categories.find((c) => c.jenis === kind);
    setCategoryId(firstCat?.id ?? '');
    setStep('form');
  }

  function formatDigits(num: number): string {
    if (num <= 0) return '';
    return String(Math.round(num)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function handleNominalChange(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setNominalText('');
      return;
    }
    setNominalText(digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
  }

  const parsedNominal = Number(nominalText.replace(/\./g, '') || '0');

  function addQuickAmount(delta: number) {
    setNominalText(formatDigits(parsedNominal + delta));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!harian) return;
    setError(null);

    if (parsedNominal <= 0) {
      setError('Masukkan nominal lebih dari Rp 0.');
      return;
    }

    setSaving(true);
    const resolvedCategoryId = categoryId || filteredCategories[0]?.id || null;
    const res = editingTransaction
      ? await harian.updateTransaction(editingTransaction.id, {
          jenis,
          nominal: parsedNominal,
          category_id: resolvedCategoryId,
          tanggal,
          catatan: catatan.trim(),
          metode,
        })
      : await harian.addTransaction({
          wallet_id: null,
          to_wallet_id: null,
          jenis,
          nominal: parsedNominal,
          category_id: resolvedCategoryId,
          tanggal,
          catatan: catatan.trim(),
          metode,
        });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? (isEn ? 'Failed to save transaction.' : 'Gagal menyimpan transaksi.'));
      return;
    }

    resetAndClose();
  }

  async function handleDelete() {
    if (!harian || !editingTransaction) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    const res = await harian.removeTransaction(editingTransaction.id);
    setSaving(false);
    if (!res.ok) {
      setError(res.error ?? (isEn ? 'Failed to delete transaction.' : 'Gagal menghapus transaksi.'));
      return;
    }
    resetAndClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Catat di Ruang Harian"
      onClick={resetAndClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') resetAndClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92dvh] sm:max-h-[88vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-2xl"
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
          <span className="h-1 w-10 rounded-full bg-[var(--color-border)]" />
        </div>

        {/* Sticky Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[var(--color-border)]/70 px-5 py-3">
          <div className="flex items-center gap-2 min-w-0">
            {(isEditing || step === 'form') && (
              <button
                type="button"
                onClick={isEditing ? resetAndClose : () => setStep('pick')}
                aria-label={isEn ? 'Back' : 'Kembali'}
                className="min-h-[36px] min-w-[36px] -ml-1.5 inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="flex items-center gap-2 min-w-0">
              {step === 'form' && (
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    jenis === 'masuk' ? 'bg-[var(--color-income)]' : 'bg-[var(--color-expense)]'
                  }`}
                />
              )}
              <h2 className="text-base font-bold truncate">
                {isEditing
                  ? isEn
                    ? 'Edit Transaction'
                    : 'Edit Transaksi'
                  : step === 'pick'
                    ? isEn
                      ? 'Record in Personal'
                      : 'Catat di Ruang Harian'
                    : jenis === 'masuk'
                      ? isEn
                        ? 'Record Income'
                        : 'Catat Pemasukan'
                      : isEn
                        ? 'Record Expense'
                        : 'Catat Pengeluaran'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Tutup"
            className="min-h-[36px] min-w-[36px] -mr-1 inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'pick' ? (
          <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] grid gap-2.5">
            <button
              type="button"
              onClick={() => pickKind('keluar')}
              className="min-h-[60px] flex items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/70 px-4 text-left hover:border-[var(--color-expense)]/60 hover:bg-[var(--color-expense)]/5 transition-colors cursor-pointer"
            >
              <span className="h-10 w-10 shrink-0 rounded-xl bg-[var(--color-expense)]/15 text-[var(--color-expense)] inline-flex items-center justify-center">
                <ArrowUpRight className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{isEn ? 'Expense' : 'Pengeluaran'}</span>
            </button>

            <button
              type="button"
              onClick={() => pickKind('masuk')}
              className="min-h-[60px] flex items-center gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/70 px-4 text-left hover:border-[var(--color-income)]/60 hover:bg-[var(--color-income)]/5 transition-colors cursor-pointer"
            >
              <span className="h-10 w-10 shrink-0 rounded-xl bg-[var(--color-income)]/15 text-[var(--color-income)] inline-flex items-center justify-center">
                <ArrowDownLeft className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{isEn ? 'Income' : 'Pemasukan'}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {error && (
                <div className="rounded-xl border border-[var(--color-expense)]/30 bg-[var(--color-expense)]/10 px-3.5 py-2 text-xs font-medium text-[var(--color-expense)]">
                  {error}
                </div>
              )}

              {isEditing && (
                <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
                  {(['keluar', 'masuk'] as const).map((k) => {
                    const active = jenis === k;
                    const activeTone =
                      k === 'masuk'
                        ? 'text-[var(--color-income)]'
                        : 'text-[var(--color-expense)]';
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setJenis(k);
                          const firstCat = harian.categories.find((c) => c.jenis === k);
                          setCategoryId(firstCat?.id ?? '');
                        }}
                        className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? `bg-[var(--color-card)] shadow-sm ${activeTone}`
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        {k === 'keluar'
                          ? isEn
                            ? 'Expense'
                            : 'Pengeluaran'
                          : isEn
                            ? 'Income'
                            : 'Pemasukan'}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Hero Nominal Input & Equal Quick Amount Pills */}
              <div className="space-y-2">
                <label htmlFor="tx-nominal" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                  <Coins className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  {isEn ? 'Amount' : 'Nominal'}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-[var(--color-text-muted)]">
                    Rp
                  </span>
                  <input
                    id="tx-nominal"
                    inputMode="numeric"
                    required
                    autoFocus
                    value={nominalText}
                    onChange={(e) => handleNominalChange(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[56px] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] pl-12 pr-10 text-2xl sm:text-3xl font-extrabold tabular-nums text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                  {parsedNominal > 0 && (
                    <button
                      type="button"
                      onClick={() => setNominalText('')}
                      aria-label={isEn ? 'Clear amount' : 'Hapus nominal'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-card)] hover:text-[var(--color-text)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {QUICK_AMOUNTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => addQuickAmount(item.value)}
                      className="min-h-[34px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-1 text-[11px] sm:text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] active:scale-95 transition-all cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kategori dengan Ikon & Warna */}
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                  <Tags className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  {isEn ? 'Category' : 'Kategori'}
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-48 sm:max-h-52 overflow-y-auto pr-0.5">
                  {filteredCategories.map((c) => {
                    const selected = (categoryId || filteredCategories[0]?.id) === c.id;
                    const catColor = c.warna ?? '#0F766E';
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategoryId(c.id)}
                        style={
                          selected
                            ? { borderColor: catColor, backgroundColor: `${catColor}1A` }
                            : undefined
                        }
                        className={`min-h-[44px] flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                          selected
                            ? 'font-bold text-[var(--color-text)] shadow-sm'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)]/80 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:border-[var(--color-border)]'
                        }`}
                      >
                        <span
                          className="h-7 w-7 shrink-0 rounded-lg inline-flex items-center justify-center text-white"
                          style={{ backgroundColor: catColor }}
                        >
                          <CategoryIcon name={c.icon} className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{c.nama}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Metode Pembayaran */}
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                  <Wallet className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  {isEn ? 'Method' : 'Metode'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_METHODS.map(({ label: m, icon: MethodIcon }) => {
                    const active = metode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMetode(m)}
                        className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)]/80 text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        <MethodIcon className="h-3.5 w-3.5 shrink-0" />
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Catatan & Tanggal (2 baris, tanggal paling bawah) */}
              <div className="space-y-3">
                <div>
                  <label htmlFor="tx-note" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] mb-1.5">
                    <FileText className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    {isEn ? 'Notes' : 'Catatan'}
                  </label>
                  <input
                    id="tx-note"
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder={isEn ? 'Optional' : 'Opsional'}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                </div>
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] mb-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    {isEn ? 'Date' : 'Tanggal'}
                  </p>
                  <DatePickerId
                    value={tanggal}
                    onChange={setTanggal}
                    ariaLabel="Tanggal transaksi"
                    openUp
                  />
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 border-t border-[var(--color-border)]/70 bg-[var(--color-card)] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] flex items-center gap-2">
              {isEditing && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDelete}
                  className={`min-h-[46px] inline-flex items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors cursor-pointer ${
                    confirmDelete
                      ? 'border-[var(--color-expense)] bg-[var(--color-expense)] text-white'
                      : 'border-[var(--color-expense)]/40 text-[var(--color-expense)] hover:bg-[var(--color-expense)]/10'
                  }`}
                >
                  <Trash2 className="h-4 w-4" />
                  {confirmDelete ? (isEn ? 'Confirm?' : 'Yakin?') : isEn ? 'Delete' : 'Hapus'}
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-bold text-white shadow-sm hover:bg-[var(--color-primary-hover)] active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {saving ? (isEn ? 'Saving...' : 'Menyimpan...') : isEn ? 'Save' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
