'use client';

import { useState, type FormEvent } from 'react';
import { Lock, Plus } from 'lucide-react';
import {
  calculateMarginAndMarkup,
  calculateProductionHpp,
  calculateServiceHpp,
} from '@/lib/finance/formulas';
import { formatRupiah } from '@/lib/harian/calculations';
import { canPerformAction, redactSensitiveProduct } from '@/lib/bisnis/permissions';
import { useBisnis } from '@/components/bisnis/BisnisProvider';
import type { ProductType } from '@/lib/finance/types';

export default function ProdukBisnisPage() {
  const { business, products, currentMember, addProduct } = useBisnis();
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<ProductType>('produksi');
  const [hargaJual, setHargaJual] = useState('');
  const [satuan, setSatuan] = useState('pcs');
  const [minStok, setMinStok] = useState('5');
  // Produksi fields
  const [bahan, setBahan] = useState('0');
  const [kemasan, setKemasan] = useState('0');
  const [tenaga, setTenaga] = useState('0');
  const [overhead, setOverhead] = useState('0');
  const [hasilBatch, setHasilBatch] = useState('1');
  // Dagang / Jasa fields
  const [tarifJam, setTarifJam] = useState('0');
  const [jamKerja, setJamKerja] = useState('1');

  if (!business) {
    return <p className="text-sm text-[var(--color-text-muted)]">Buat usaha terlebih dahulu di Kelola Usaha.</p>;
  }

  const canCreate = canPerformAction(currentMember, 'produk', 'create');

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!nama.trim()) return;
    const harga = Number(hargaJual.replace(/\D/g, '') || '0');
    let hpp = 0;

    if (jenis === 'produksi') {
      hpp = calculateProductionHpp({
        bahan: Number(bahan || '0'),
        kemasan: Number(kemasan || '0'),
        tenagaKerja: Number(tenaga || '0'),
        overhead: Number(overhead || '0'),
        hasilPerBatch: Math.max(1, Number(hasilBatch || '1')),
      }).hppPerUnit;
    } else if (jenis === 'jasa') {
      hpp = calculateServiceHpp({
        bahanHabisPakai: Number(bahan || '0'),
        tarifPerJam: Number(tarifJam || '0'),
        jamKerja: Number(jamKerja || '1'),
      });
    }

    addProduct({
      nama: nama.trim(),
      jenis,
      harga_jual: harga,
      hpp,
      satuan: satuan.trim() || 'pcs',
      min_stok: Number(minStok || '0'),
      stok_qty: 0,
      stok_nilai: 0,
      hasil_per_batch: jenis === 'produksi' ? Math.max(1, Number(hasilBatch || '1')) : 1,
    });

    setNama('');
    setHargaJual('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Produk & HPP</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Kelola produk produksi, barang dagang, dan jasa.
        </p>
      </div>

      {canCreate && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
        >
          <h2 className="text-base font-bold">Tambah Produk</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama produk"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm sm:col-span-2"
            />
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as ProductType)}
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
            >
              <option value="produksi">Produksi (Resep Batch)</option>
              <option value="dagang">Barang Dagang</option>
              <option value="jasa">Jasa</option>
            </select>
            <input
              required
              inputMode="numeric"
              value={hargaJual}
              onChange={(e) => setHargaJual(e.target.value)}
              placeholder="Harga jual (Rp)"
              className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm tabular-nums"
            />
          </div>

          {jenis === 'produksi' && (
            <div className="grid gap-3 sm:grid-cols-5">
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Bahan (Rp)</label>
                <input type="number" min="0" value={bahan} onChange={(e) => setBahan(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Kemasan (Rp)</label>
                <input type="number" min="0" value={kemasan} onChange={(e) => setKemasan(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Tenaga (Rp)</label>
                <input type="number" min="0" value={tenaga} onChange={(e) => setTenaga(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Overhead (Rp)</label>
                <input type="number" min="0" value={overhead} onChange={(e) => setOverhead(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Hasil/Batch</label>
                <input type="number" min="1" value={hasilBatch} onChange={(e) => setHasilBatch(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
            </div>
          )}

          {jenis === 'jasa' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Bahan Habis Pakai (Rp)</label>
                <input type="number" min="0" value={bahan} onChange={(e) => setBahan(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Tarif/Jam (Rp)</label>
                <input type="number" min="0" value={tarifJam} onChange={(e) => setTarifJam(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Jam Kerja</label>
                <input type="number" min="1" value={jamKerja} onChange={(e) => setJamKerja(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
            </div>
          )}

          {jenis === 'dagang' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Satuan</label>
                <input value={satuan} onChange={(e) => setSatuan(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-text-muted)] mb-1">Batas Minimum Stok</label>
                <input type="number" min="0" value={minStok} onChange={(e) => setMinStok(e.target.value)} className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm" />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Simpan Produk
          </button>
        </form>
      )}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          Belum ada produk. Tambahkan produk pertama Anda di atas.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => {
            const { marginPersen } = calculateMarginAndMarkup({ hpp: p.hpp, hargaJual: p.harga_jual });
            const safe = redactSensitiveProduct(
              { ...p, margin: marginPersen },
              currentMember.sensitive
            );
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-[var(--color-primary)]">
                    {p.jenis}
                  </span>
                  {p.jenis === 'dagang' && (
                    <span className="text-xs text-[var(--color-text-muted)]">
                      Stok: {p.stok_qty} {p.satuan}
                    </span>
                  )}
                </div>
                <p className="font-bold text-base">{p.nama}</p>
                <p className="text-sm font-semibold tabular-nums">
                  Harga Jual: {formatRupiah(p.harga_jual)}
                </p>
                <div className="pt-2 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)] flex justify-between">
                  <span>
                    HPP:{' '}
                    {safe.hpp !== null ? (
                      <strong className="text-[var(--color-text)] tabular-nums">{formatRupiah(safe.hpp)}</strong>
                    ) : (
                      <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Tersembunyi</span>
                    )}
                  </span>
                  <span>
                    Margin:{' '}
                    {safe.margin !== null ? (
                      <strong className="text-[var(--color-income)] tabular-nums">{safe.margin}%</strong>
                    ) : (
                      <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Tersembunyi</span>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
