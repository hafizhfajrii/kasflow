'use client';

import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { CategoryKind } from '@/lib/harian/calculations';
import { useHarian } from '@/components/harian/HarianProvider';

export default function KategoriHarianPage() {
  const { categories, addCategory, renameCategory, removeCategory } = useHarian();
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<CategoryKind>('keluar');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await addCategory({ nama, jenis });
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambah kategori.');
      return;
    }
    setNama('');
  }

  async function handleSaveRename(id: string) {
    const res = await renameCategory(id, editingName);
    if (res.ok) {
      setEditingId(null);
      setEditingName('');
    }
  }

  const masukCats = categories.filter((c) => c.jenis === 'masuk');
  const keluarCats = categories.filter((c) => c.jenis === 'keluar');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Kategori Harian</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Atur kategori pemasukan dan pengeluaran pribadi Anda.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
      >
        <h2 className="text-base font-bold">Tambah Kategori</h2>
        {error && <p className="text-sm text-[var(--color-expense)]">{error}</p>}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Nama kategori baru"
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
          />
          <select
            value={jenis}
            onChange={(e) => setJenis(e.target.value as CategoryKind)}
            className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
          >
            <option value="keluar">Pengeluaran</option>
            <option value="masuk">Pemasukan</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-2">
        {[
          { title: 'Pengeluaran', items: keluarCats, accent: 'text-[var(--color-expense)]' },
          { title: 'Pemasukan', items: masukCats, accent: 'text-[var(--color-income)]' },
        ].map((group) => (
          <section
            key={group.title}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
          >
            <h2 className={`text-base font-bold ${group.accent}`}>{group.title}</h2>
            <ul className="divide-y divide-[var(--color-border)]">
              {group.items.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                  {editingId === c.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 min-h-[40px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveRename(c.id)}
                        aria-label="Simpan nama"
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-primary)] hover:bg-[var(--color-bg)] cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium">{c.nama}</span>
                      <div className="flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c.id);
                            setEditingName(c.nama);
                          }}
                          aria-label={`Ubah ${c.nama}`}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCategory(c.id)}
                          aria-label={`Hapus ${c.nama}`}
                          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:text-[var(--color-expense)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
