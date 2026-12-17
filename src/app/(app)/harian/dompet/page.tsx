'use client';

import { useState, type FormEvent } from 'react';
import { Banknote, Landmark, Plus, Smartphone, Trash2 } from 'lucide-react';
import {
  calculateTotalBalance,
  calculateWalletBalance,
  formatRupiah,
  type WalletKind,
} from '@/lib/harian/calculations';
import { useHarian } from '@/components/harian/HarianProvider';

export default function DompetHarianPage() {
  const { wallets, transactions, addWallet, removeWallet } = useHarian();
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<WalletKind>('tunai');
  const [saldoText, setSaldoText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const totalBalance = calculateTotalBalance(wallets, transactions);

  function handleSaldoChange(raw: string) {
    const digits = raw.replace(/\D/g, '');
    setSaldoText(digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');
  }

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const saldoAwal = Number(saldoText.replace(/\./g, '') || '0');
    const res = await addWallet({ nama, jenis, saldo_awal: saldoAwal });
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambah dompet.');
      return;
    }
    setNama('');
    setSaldoText('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Dompet Harian</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Total saldo semua dompet:{' '}
            <span className="font-bold text-[var(--color-text)] tabular-nums">
              {formatRupiah(totalBalance)}
            </span>
          </p>
        </div>
      </div>

      {/* Form Tambah Dompet */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
      >
        <h2 className="text-base font-bold">Tambah Dompet Baru</h2>
        {error && <p className="text-sm text-[var(--color-expense)]">{error}</p>}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wallet-name" className="block text-xs font-medium mb-1">
              Nama dompet
            </label>
            <input
              id="wallet-name"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="misal: BCA, GoPay, Dompet"
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="wallet-kind" className="block text-xs font-medium mb-1">
              Jenis
            </label>
            <select
              id="wallet-kind"
              value={jenis}
              onChange={(e) => setJenis(e.target.value as WalletKind)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            >
              <option value="tunai">Tunai</option>
              <option value="bank">Bank</option>
              <option value="ewallet">E-Wallet</option>
            </select>
          </div>

          <div>
            <label htmlFor="wallet-saldo" className="block text-xs font-medium mb-1">
              Saldo awal (Rp)
            </label>
            <input
              id="wallet-saldo"
              inputMode="numeric"
              value={saldoText}
              onChange={(e) => handleSaldoChange(e.target.value)}
              placeholder="0"
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Tambah Dompet
        </button>
      </form>

      {/* Daftar Dompet */}
      {wallets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center">
          <p className="text-sm font-medium">Belum ada dompet.</p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Tambahkan dompet pertama Anda di atas (misalnya Tunai atau Rekening Bank).
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((w) => {
            const balance = calculateWalletBalance(w, transactions);
            const Icon = w.jenis === 'bank' ? Landmark : w.jenis === 'ewallet' ? Smartphone : Banknote;
            return (
              <div
                key={w.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] uppercase">
                    <Icon className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    <span>{w.jenis}</span>
                  </div>
                  <p className="font-bold text-base">{w.nama}</p>
                  <p
                    className={`text-lg font-bold tabular-nums ${
                      balance < 0 ? 'text-[var(--color-expense)]' : 'text-[var(--color-text)]'
                    }`}
                  >
                    {formatRupiah(balance)}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    Saldo awal: {formatRupiah(w.saldo_awal)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeWallet(w.id)}
                  aria-label={`Hapus dompet ${w.nama}`}
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-expense)]/10 hover:text-[var(--color-expense)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
