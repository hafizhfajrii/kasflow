'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, Boxes } from 'lucide-react';
import { formatRupiah } from '@/lib/harian/calculations';
import { canPerformAction } from '@/lib/bisnis/permissions';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function StokBisnisPage() {
  const {
    business,
    products,
    stockMovements,
    currentMember,
    recordStockPurchase,
    recordStockOpname,
  } = useBisnis();

  const dagangProducts = products.filter((p) => p.jenis === 'dagang');
  const [selectedId, setSelectedId] = useState(dagangProducts[0]?.id ?? '');
  const [qty, setQty] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [catatan, setCatatan] = useState('');
  const [opnameDelta, setOpnameDelta] = useState('');
  const [opnameReason, setOpnameReason] = useState('selisih hitung');
  const [error, setError] = useState<string | null>(null);

  if (!business) {
    return <p className="text-sm text-[var(--color-text-muted)]">Buat usaha terlebih dahulu di Kelola Usaha.</p>;
  }

  const canCreate = canPerformAction(currentMember, 'stok', 'create');
  const targetId = selectedId || dagangProducts[0]?.id || '';

  function handlePurchase(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!targetId) return;
    const res = recordStockPurchase(targetId, Number(qty || '0'), Number(totalCost || '0'), catatan);
    if (!res.ok) {
      setError(res.error ?? 'Gagal mencatat pembelian stok.');
      return;
    }
    setQty('');
    setTotalCost('');
    setCatatan('');
  }

  function handleOpname(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!targetId) return;
    const res = recordStockOpname(targetId, Number(opnameDelta || '0'), opnameReason);
    if (!res.ok) {
      setError(res.error ?? 'Gagal melakukan stok opname.');
      return;
    }
    setOpnameDelta('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Stok Barang Dagang</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Pembelian stok otomatis menghitung ulang HPP rata-rata bergerak.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-[var(--color-expense)]/10 px-4 py-2.5 text-sm text-[var(--color-expense)]">
          {error}
        </div>
      )}

      {dagangProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          Belum ada produk bertipe <strong>Barang Dagang</strong>. Tambahkan produk dagang di tab Produk terlebih dahulu.
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dagangProducts.map((p) => {
              const low = p.stok_qty <= p.min_stok;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-bold">{p.nama}</p>
                    {low && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warning)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-warning)]">
                        <AlertTriangle className="h-3 w-3" /> Menipis
                      </span>
                    )}
                  </div>
                  <p className="text-xl font-bold tabular-nums">
                    {p.stok_qty} <span className="text-xs font-normal text-[var(--color-text-muted)]">{p.satuan}</span>
                  </p>
                  {currentMember.sensitive.see_hpp && (
                    <p className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      Nilai: {formatRupiah(p.stok_nilai)} · Avg: {formatRupiah(p.hpp)}/{p.satuan}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {canCreate && (
            <div className="grid gap-4 md:grid-cols-2">
              <form
                onSubmit={handlePurchase}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <Boxes className="h-4 w-4 text-[var(--color-primary)]" />
                  <h2 className="text-base font-bold">Catat Pembelian Stok</h2>
                </div>
                <select
                  value={targetId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                >
                  {dagangProducts.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min="1"
                    required
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="Jumlah unit"
                    className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    value={totalCost}
                    onChange={(e) => setTotalCost(e.target.value)}
                    placeholder="Total biaya + ongkir"
                    className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  />
                </div>
                <input
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan pembelian (opsional)"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
                >
                  Simpan Pembelian Stok
                </button>
              </form>

              <form
                onSubmit={handleOpname}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
              >
                <h2 className="text-base font-bold">Penyesuaian / Stok Opname</h2>
                <select
                  value={targetId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                >
                  {dagangProducts.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    required
                    value={opnameDelta}
                    onChange={(e) => setOpnameDelta(e.target.value)}
                    placeholder="Selisih (+2 / -3)"
                    className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  />
                  <select
                    value={opnameReason}
                    onChange={(e) => setOpnameReason(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                  >
                    <option value="selisih hitung">Selisih hitung</option>
                    <option value="rusak">Rusak</option>
                    <option value="hilang">Hilang</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] text-sm font-semibold hover:bg-[var(--color-bg)] cursor-pointer"
                >
                  Simpan Opname
                </button>
              </form>
            </div>
          )}

          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
            <h2 className="text-base font-bold">Riwayat Pergerakan Stok</h2>
            {stockMovements.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">Belum ada pergerakan stok.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)] text-xs">
                {stockMovements.slice(0, 15).map((m) => (
                  <li key={m.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      <strong className="uppercase">{m.jenis}</strong> ({m.qty_delta > 0 ? `+${m.qty_delta}` : m.qty_delta}) · {m.alasan}
                    </span>
                    {currentMember.sensitive.see_hpp && (
                      <span className="tabular-nums font-medium">{formatRupiah(m.total_cost)}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
