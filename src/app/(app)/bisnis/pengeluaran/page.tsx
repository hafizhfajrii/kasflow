'use client';

import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { canPerformAction } from '@/lib/bisnis/permissions';
import { formatRupiah, getTodayWib } from '@/lib/harian/calculations';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function PengeluaranBisnisPage() {
  const { business, expenses, currentMember, addExpense, voidExpense } = useBisnis();
  const [jenis, setJenis] = useState<'operasional' | 'pembelian_bahan'>('operasional');
  const [kategori, setKategori] = useState('Listrik & Air');
  const [nominal, setNominal] = useState('');
  const [tanggal, setTanggal] = useState(getTodayWib());
  const [catatan, setCatatan] = useState('');

  if (!business) {
    return <p className="text-sm text-[var(--color-text-muted)]">Buat usaha terlebih dahulu di Kelola Usaha.</p>;
  }

  const canCreate = canPerformAction(currentMember, 'pengeluaran', 'create');
  const activeExpenses = expenses.filter((e) => !e.deleted_at);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = Number(nominal.replace(/\D/g, '') || '0');
    if (val <= 0) return;
    addExpense({
      tanggal,
      jenis,
      kategori: kategori.trim() || 'Operasional',
      nominal: val,
      catatan: catatan.trim(),
    });
    setNominal('');
    setCatatan('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Pengeluaran Bisnis</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Pisahkan biaya operasional (sewa, listrik, gaji) dari pembelian bahan baku produksi.
        </p>
      </div>

      {canCreate && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
        >
          <h2 className="text-base font-bold">Catat Pengeluaran</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={jenis}
              onChange={(e) => {
                const v = e.target.value as 'operasional' | 'pembelian_bahan';
                setJenis(v);
                setKategori(v === 'operasional' ? 'Listrik & Air' : 'Belanja Bahan Baku');
              }}
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            >
              <option value="operasional">Biaya Operasional (Laba Rugi & Kas)</option>
              <option value="pembelian_bahan">Pembelian Bahan (Arus Kas Saja)</option>
            </select>

            <input
              required
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              placeholder="Kategori (Sewa, Gaji, Bahan)"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />

            <input
              required
              inputMode="numeric"
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              placeholder="Nominal (Rp)"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm tabular-nums"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan (opsional)"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />
          </div>

          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            Simpan Pengeluaran
          </button>
        </form>
      )}

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)]">
        {activeExpenses.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--color-text-muted)]">
            Belum ada pengeluaran bisnis tercatat.
          </p>
        ) : (
          activeExpenses.map((e) => {
            const canDelete = canPerformAction(currentMember, 'pengeluaran', 'delete', e.created_by);
            return (
              <div key={e.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{e.kategori}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {e.tanggal} · {e.jenis === 'operasional' ? 'Operasional' : 'Pembelian Bahan'}
                    {e.catatan ? ` · ${e.catatan}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {currentMember.sensitive.see_expenses && (
                    <span className="text-sm font-bold tabular-nums text-[var(--color-expense)]">
                      − {formatRupiah(e.nominal)}
                    </span>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => voidExpense(e.id)}
                      aria-label="Batalkan pengeluaran"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-expense)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
