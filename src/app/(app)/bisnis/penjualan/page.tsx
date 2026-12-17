'use client';

import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { hasExistingSalesOnDate } from '@/lib/bisnis/sales';
import { canPerformAction } from '@/lib/bisnis/permissions';
import { formatRupiah, getTodayWib } from '@/lib/harian/calculations';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function PenjualanBisnisPage() {
  const {
    business,
    products,
    sales,
    currentMember,
    recordSale,
    markSalePaid,
    voidSale,
  } = useBisnis();

  const [mode, setMode] = useState<'transaksi' | 'rekap'>('transaksi');
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [qty, setQty] = useState('1');
  const [diskon, setDiskon] = useState('0');
  const [statusBayar, setStatusBayar] = useState<'lunas' | 'utang'>('lunas');
  const [tanggal, setTanggal] = useState(getTodayWib());
  const [catatan, setCatatan] = useState('');
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!business) {
    return <p className="text-sm text-[var(--color-text-muted)]">Buat usaha terlebih dahulu di Kelola Usaha.</p>;
  }

  const canCreate = canPerformAction(currentMember, 'penjualan', 'create');
  const activeSales = sales.filter((s) => !s.deleted_at);
  const selectedProdId = productId || products[0]?.id || '';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!selectedProdId) {
      setError('Tambahkan produk terlebih dahulu di tab Produk.');
      return;
    }

    // Kasus Uji 11: Rekap harian pada tanggal yang sudah punya transaksi wajib konfirmasi
    if (mode === 'rekap' && hasExistingSalesOnDate(activeSales, tanggal) && !confirmDuplicate) {
      setConfirmDuplicate(true);
      return;
    }

    const res = recordSale({
      tanggal,
      mode,
      status_bayar: statusBayar,
      diskon: Number(diskon || '0'),
      items: [{ product_id: selectedProdId, qty: Math.max(1, Number(qty || '1')) }],
      catatan: catatan.trim(),
    });

    if (!res.ok) {
      setError(res.error ?? 'Gagal mencatat penjualan.');
      return;
    }

    setQty('1');
    setDiskon('0');
    setCatatan('');
    setConfirmDuplicate(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Penjualan</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Catat per transaksi atau rekap harian. Stok dagang dan HPP otomatis tercatat.
        </p>
      </div>

      {canCreate && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base font-bold">Catat Penjualan</h2>
            <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('transaksi');
                  setConfirmDuplicate(false);
                }}
                className={`min-h-[34px] rounded-lg px-3 font-semibold cursor-pointer ${
                  mode === 'transaksi' ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-muted)]'
                }`}
              >
                Per Transaksi
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('rekap');
                  setConfirmDuplicate(false);
                }}
                className={`min-h-[34px] rounded-lg px-3 font-semibold cursor-pointer ${
                  mode === 'rekap' ? 'bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-muted)]'
                }`}
              >
                Rekap Harian
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[var(--color-expense)]/10 px-3.5 py-2 text-xs text-[var(--color-expense)]">
              {error}
            </div>
          )}

          {confirmDuplicate && (
            <div className="rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-3.5 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-warning)] mt-0.5" />
              <p>
                Tanggal <strong>{tanggal}</strong> sudah memiliki transaksi penjualan. Simpan rekap harian ini berisiko tercatat ganda. Klik tombol simpan lagi untuk konfirmasi.
              </p>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-4">
            <select
              value={selectedProdId}
              onChange={(e) => setProductId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm sm:col-span-2"
            >
              {products.length === 0 ? (
                <option value="">Belum ada produk</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} ({formatRupiah(p.harga_jual)})
                  </option>
                ))
              )}
            </select>

            <input
              type="number"
              min="1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Jumlah"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />

            <input
              type="number"
              min="0"
              value={diskon}
              onChange={(e) => setDiskon(e.target.value)}
              placeholder="Diskon (Rp)"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={statusBayar}
              onChange={(e) => setStatusBayar(e.target.value as 'lunas' | 'utang')}
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            >
              <option value="lunas">Lunas (Masuk Kas)</option>
              <option value="utang">Utang / Piutang Pelanggan</option>
            </select>

            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setConfirmDuplicate(false);
              }}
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
            {confirmDuplicate ? 'Konfirmasi & Simpan Rekap' : 'Simpan Penjualan'}
          </button>
        </form>
      )}

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)]">
        {activeSales.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--color-text-muted)]">
            Belum ada penjualan tercatat.
          </p>
        ) : (
          activeSales.map((s) => {
            const canDelete = canPerformAction(currentMember, 'penjualan', 'delete', s.created_by);
            const canUpdate = canPerformAction(currentMember, 'penjualan', 'update', s.created_by);
            return (
              <div key={s.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {s.items.map((i) => `${i.product_nama} ×${i.qty}`).join(', ')}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {s.tanggal} · {s.mode} ·{' '}
                    <span
                      className={
                        s.status_bayar === 'utang'
                          ? 'text-[var(--color-warning)] font-semibold'
                          : 'text-[var(--color-income)] font-semibold'
                      }
                    >
                      {s.status_bayar === 'utang' ? 'Piutang (Belum Lunas)' : 'Lunas'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {currentMember.sensitive.see_revenue && (
                    <span className="text-sm font-bold tabular-nums text-[var(--color-income)]">
                      + {formatRupiah(s.total)}
                    </span>
                  )}
                  {s.status_bayar === 'utang' && canUpdate && (
                    <button
                      type="button"
                      onClick={() => markSalePaid(s.id)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2.5 text-xs font-semibold hover:bg-[var(--color-bg)] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-income)]" />
                      Tandai Lunas
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => voidSale(s.id)}
                      aria-label="Batalkan penjualan"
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
