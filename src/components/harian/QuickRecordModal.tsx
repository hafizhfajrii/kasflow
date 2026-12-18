'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { getTodayWib, type CategoryKind } from '@/lib/harian/calculations';
import { CategoryIcon } from '@/lib/harian/category-icons';
import { DatePickerId } from '@/components/ui/DatePickerId';
import { useLanguage } from '@/lib/i18n/language';
import { useHarianOptional } from './HarianProvider';

type QuickRecordModalProps = {
  open: boolean;
  onClose: () => void;
};

const QUICK_AMOUNTS = [
  { label: '+1k', value: 1_000 },
  { label: '+5k', value: 5_000 },
  { label: '+10k', value: 10_000 },
  { label: '+20k', value: 20_000 },
  { label: '+50k', value: 50_000 },
  { label: '+100k', value: 100_000 },
] as const;

const PAYMENT_METHODS = ['Cash', 'QRIS / E-Wallet', 'Transfer Bank', 'Kartu'] as const;

export function QuickRecordModal({ open, onClose }: QuickRecordModalProps) {
  const locale = useLanguage();
  const isEn = locale === 'en';
  const harian = useHarianOptional();
  const [step, setStep] = useState<'pick' | 'form'>('pick');
  const [jenis, setJenis] = useState<CategoryKind>('keluar');
  const [nominalText, setNominalText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [metode, setMetode] = useState<string>('Cash');
  const [tanggal, setTanggal] = useState(getTodayWib());
  const [catatan, setCatatan] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
    const res = await harian.addTransaction({
      wallet_id: null,
      to_wallet_id: null,
      jenis,
      nominal: parsedNominal,
      category_id: categoryId || filteredCategories[0]?.id || null,
      tanggal,
      catatan: catatan.trim(),
      metode,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan transaksi.');
      return;
    }

    resetAndClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Catat di Ruang Harian"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold">
            {step === 'pick'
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
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'pick' ? (
          <div className="grid gap-2.5">
            <button
              type="button"
              onClick={() => pickKind('keluar')}
              className="min-h-[52px] flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-left hover:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              <ArrowUpRight className="h-5 w-5 text-[var(--color-expense)]" />
              <span className="text-sm font-semibold">{isEn ? 'Expense' : 'Pengeluaran'}</span>
            </button>

            <button
              type="button"
              onClick={() => pickKind('masuk')}
              className="min-h-[52px] flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-left hover:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              <ArrowDownLeft className="h-5 w-5 text-[var(--color-income)]" />
              <span className="text-sm font-semibold">{isEn ? 'Income' : 'Pemasukan'}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-[var(--color-expense)]/10 px-3.5 py-2 text-xs text-[var(--color-expense)]">
                {error}
              </div>
            )}

            {/* Nominal dengan Rp di depan & pintasan cepat */}
            <div className="space-y-2">
              <label htmlFor="tx-nominal" className="block text-xs font-medium">
                {isEn ? 'Amount' : 'Nominal'}
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-[var(--color-text-muted)]">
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
                  className="w-full min-h-[48px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] pl-11 pr-3.5 text-lg font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => addQuickAmount(item.value)}
                    className="min-h-[32px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
                {parsedNominal > 0 && (
                  <button
                    type="button"
                    onClick={() => setNominalText('')}
                    className="min-h-[32px] rounded-lg border border-[var(--color-border)] px-2.5 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-expense)] cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Kategori dengan Ikon & Warna */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium">{isEn ? 'Category' : 'Kategori'}</p>
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-0.5">
                {filteredCategories.map((c) => {
                  const selected = (categoryId || filteredCategories[0]?.id) === c.id;
                  const catColor = c.warna ?? '#0F766E';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryId(c.id)}
                      className={`min-h-[42px] flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 font-semibold text-[var(--color-text)]'
                          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-lg inline-flex items-center justify-center text-white"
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
            <div className="space-y-1.5">
              <p className="text-xs font-medium">{isEn ? 'Method' : 'Metode'}</p>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((m) => {
                  const active = metode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMetode(m)}
                      className={`min-h-[34px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tanggal (Kalender) & Catatan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="block text-xs font-medium mb-1">{isEn ? 'Date (WIB)' : 'Tanggal (WIB)'}</p>
                <DatePickerId value={tanggal} onChange={setTanggal} ariaLabel="Tanggal transaksi" />
              </div>
              <div>
                <label htmlFor="tx-note" className="block text-xs font-medium mb-1">
                  {isEn ? 'Notes' : 'Catatan'}
                </label>
                <input
                  id="tx-note"
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder={isEn ? 'Optional' : 'Opsional'}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep('pick')}
                className="min-h-[44px] rounded-xl border border-[var(--color-border)] px-4 text-sm font-medium cursor-pointer"
              >
                {isEn ? 'Back' : 'Kembali'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 cursor-pointer"
              >
                {saving ? (isEn ? 'Saving...' : 'Menyimpan...') : isEn ? 'Save' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
