'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, AlertTriangle, X } from 'lucide-react';
import {
  calculateWalletBalance,
  formatRupiah,
  getTodayWib,
  wouldCauseNegativeBalance,
  type TransactionKind,
} from '@/lib/harian/calculations';
import { useHarianOptional } from './HarianProvider';

type QuickRecordModalProps = {
  open: boolean;
  onClose: () => void;
};

export function QuickRecordModal({ open, onClose }: QuickRecordModalProps) {
  const harian = useHarianOptional();
  const [step, setStep] = useState<'pick' | 'form'>('pick');
  const [jenis, setJenis] = useState<TransactionKind>('keluar');
  const [nominalText, setNominalText] = useState('');
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tanggal, setTanggal] = useState(getTodayWib());
  const [catatan, setCatatan] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmNegative, setConfirmNegative] = useState(false);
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

  const activeWallets = harian.wallets;
  const filteredCategories = harian.categories.filter(
    (c) => c.jenis === (jenis === 'masuk' ? 'masuk' : 'keluar')
  );

  function resetAndClose() {
    setStep('pick');
    setNominalText('');
    setCatatan('');
    setError(null);
    setConfirmNegative(false);
    onClose();
  }

  function pickKind(kind: TransactionKind) {
    setJenis(kind);
    setError(null);
    setConfirmNegative(false);
    setTanggal(getTodayWib());
    setWalletId(activeWallets[0]?.id ?? '');
    setToWalletId(activeWallets[1]?.id ?? activeWallets[0]?.id ?? '');
    const firstCat = harian?.categories.find((c) => c.jenis === (kind === 'masuk' ? 'masuk' : 'keluar'));
    setCategoryId(firstCat?.id ?? '');
    setStep('form');
  }

  function handleNominalChange(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) {
      setNominalText('');
      return;
    }
    const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    setNominalText(formatted);
    setConfirmNegative(false);
  }

  const parsedNominal = Number(nominalText.replace(/\./g, '') || '0');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!harian) return;
    setError(null);

    if (activeWallets.length === 0) {
      setError('Buat minimal 1 dompet terlebih dahulu.');
      return;
    }
    if (parsedNominal <= 0) {
      setError('Masukkan nominal lebih dari Rp 0.');
      return;
    }

    const selectedWallet = activeWallets.find((w) => w.id === walletId) ?? activeWallets[0];
    if (!selectedWallet) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }

    if (jenis !== 'masuk') {
      const currentBal = calculateWalletBalance(selectedWallet, harian.transactions);
      if (wouldCauseNegativeBalance(currentBal, parsedNominal) && !confirmNegative) {
        setConfirmNegative(true);
        return;
      }
    }

    setSaving(true);
    const res = await harian.addTransaction({
      wallet_id: selectedWallet.id,
      to_wallet_id: jenis === 'transfer' ? toWalletId : null,
      jenis,
      nominal: parsedNominal,
      category_id: jenis === 'transfer' ? null : categoryId || null,
      tanggal,
      catatan: catatan.trim(),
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold">
            {step === 'pick'
              ? 'Catat di Ruang Harian'
              : jenis === 'masuk'
                ? 'Catat Pemasukan'
                : jenis === 'keluar'
                  ? 'Catat Pengeluaran'
                  : 'Transfer Antar Dompet'}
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
              <div>
                <p className="text-sm font-semibold">Pengeluaran</p>
                <p className="text-xs text-[var(--color-text-muted)]">Belanja, makan, tagihan</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => pickKind('masuk')}
              className="min-h-[52px] flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-left hover:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              <ArrowDownLeft className="h-5 w-5 text-[var(--color-income)]" />
              <div>
                <p className="text-sm font-semibold">Pemasukan</p>
                <p className="text-xs text-[var(--color-text-muted)]">Gaji, bonus, pendapatan lain</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => pickKind('transfer')}
              className="min-h-[52px] flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 text-left hover:border-[var(--color-primary)] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="h-5 w-5 text-[var(--color-primary)]" />
              <div>
                <p className="text-sm font-semibold">Transfer Antar Dompet</p>
                <p className="text-xs text-[var(--color-text-muted)]">Pindah saldo antar tunai/bank/e-wallet</p>
              </div>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-xl bg-[var(--color-expense)]/10 px-3.5 py-2 text-xs text-[var(--color-expense)]">
                {error}
              </div>
            )}

            {confirmNegative && (
              <div className="rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-3 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-warning)] mt-0.5" />
                  <p>
                    Transaksi sebesar <strong>{formatRupiah(parsedNominal)}</strong> akan membuat saldo dompet menjadi negatif. Tekan simpan lagi untuk konfirmasi.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="tx-nominal" className="block text-xs font-medium mb-1">
                Nominal (Rp)
              </label>
              <input
                id="tx-nominal"
                inputMode="numeric"
                required
                autoFocus
                value={nominalText}
                onChange={(e) => handleNominalChange(e.target.value)}
                placeholder="50.000"
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-base font-bold tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tx-wallet" className="block text-xs font-medium mb-1">
                  {jenis === 'transfer' ? 'Dari Dompet' : 'Dompet'}
                </label>
                <select
                  id="tx-wallet"
                  value={walletId}
                  onChange={(e) => {
                    setWalletId(e.target.value);
                    setConfirmNegative(false);
                  }}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                >
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nama}
                    </option>
                  ))}
                </select>
              </div>

              {jenis === 'transfer' ? (
                <div>
                  <label htmlFor="tx-to-wallet" className="block text-xs font-medium mb-1">
                    Ke Dompet
                  </label>
                  <select
                    id="tx-to-wallet"
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  >
                    {activeWallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.nama}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label htmlFor="tx-category" className="block text-xs font-medium mb-1">
                    Kategori
                  </label>
                  <select
                    id="tx-category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  >
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tx-date" className="block text-xs font-medium mb-1">
                  Tanggal (WIB)
                </label>
                <input
                  id="tx-date"
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="tx-note" className="block text-xs font-medium mb-1">
                  Catatan
                </label>
                <input
                  id="tx-note"
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Opsional"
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
                Kembali
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 cursor-pointer"
              >
                {confirmNegative ? 'Konfirmasi & Simpan' : saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
