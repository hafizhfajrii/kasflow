'use client';

import { useState, type FormEvent } from 'react';
import { Check, Palette, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toTitleCase, type CategoryKind } from '@/lib/harian/calculations';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
} from '@/lib/harian/category-icons';
import { useLanguage } from '@/lib/i18n/language';
import { SelectId } from '@/components/ui/SelectId';
import { useHarian } from '@/components/harian/HarianProvider';

function ColorPalettePicker({
  value,
  onChange,
  size = 'md',
  isEn,
}: {
  value: string;
  onChange: (hex: string) => void;
  size?: 'sm' | 'md';
  isEn: boolean;
}) {
  const isCustom = !CATEGORY_COLOR_OPTIONS.some((h) => h.toLowerCase() === value.toLowerCase());
  const btnSize = size === 'sm' ? 'h-6 w-6' : 'h-8 w-8';
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {CATEGORY_COLOR_OPTIONS.map((hex) => (
        <button
          key={hex}
          type="button"
          onClick={() => onChange(hex)}
          aria-label={`Pilih warna ${hex}`}
          className={`${btnSize} rounded-full border-2 transition-transform cursor-pointer ${
            value.toLowerCase() === hex.toLowerCase()
              ? 'border-[var(--color-text)] scale-110'
              : 'border-transparent'
          }`}
          style={{ backgroundColor: hex }}
        />
      ))}
      <label
        title={isEn ? 'Custom hex color' : 'Pilih warna hex kustom'}
        className={`relative ${btnSize} rounded-full border-2 inline-flex items-center justify-center cursor-pointer overflow-hidden transition-transform ${
          isCustom
            ? 'border-[var(--color-text)] scale-110'
            : 'border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)]'
        }`}
        style={{ backgroundColor: isCustom ? value : 'var(--color-bg)' }}
      >
        <Palette className={`${iconSize} text-[var(--color-text-muted)]`} />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={isEn ? 'Custom hex color' : 'Warna hex kustom'}
          className="sr-only"
        />
      </label>
    </div>
  );
}

function IconGridPicker({
  value,
  onChange,
  size = 'md',
}: {
  value: string;
  onChange: (name: string) => void;
  size?: 'sm' | 'md';
}) {
  const btnClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : 'min-h-[40px] min-w-[40px] rounded-xl';
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <div className="flex flex-wrap gap-1.5 sm:gap-2">
      {CATEGORY_ICON_OPTIONS.map((opt) => {
        const IconComp = opt.icon;
        const selected = value === opt.name;
        return (
          <button
            key={opt.name}
            type="button"
            onClick={() => onChange(opt.name)}
            title={opt.label}
            aria-label={`Ikon ${opt.label}`}
            className={`${btnClass} inline-flex items-center justify-center border cursor-pointer transition-colors ${
              selected
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <IconComp className={iconClass} />
          </button>
        );
      })}
    </div>
  );
}

export default function KategoriHarianPage() {
  const locale = useLanguage();
  const isEn = locale === 'en';
  const { categories, addCategory, updateCategory, removeCategory } = useHarian();
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState<CategoryKind>('keluar');
  const [warna, setWarna] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [icon, setIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0].name);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingWarna, setEditingWarna] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [editingIcon, setEditingIcon] = useState<string>('Tag');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (adding) return;
    setError(null);
    setAdding(true);
    const res = await addCategory({ nama, jenis, warna, icon });
    setAdding(false);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambah kategori.');
      return;
    }
    setNama('');
  }

  async function handleSaveEdit(id: string) {
    const res = await updateCategory(id, {
      nama: editingName,
      warna: editingWarna,
      icon: editingIcon,
    });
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
        <h1 className="text-xl font-bold">{isEn ? 'Categories' : 'Kategori'}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          {isEn
            ? 'Manage your income and expense categories.'
            : 'Kelola kategori pemasukan dan pengeluaran.'}
        </p>
      </div>

      {/* Form Tambah Kategori */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
      >
        <h2 className="text-base font-bold">{isEn ? 'Add Category' : 'Tambah Kategori'}</h2>
        {error && <p className="text-sm text-[var(--color-expense)]">{error}</p>}

        {/* Pratinjau Sementara */}
        <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/60 p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-9 w-9 shrink-0 rounded-xl inline-flex items-center justify-center text-white transition-colors"
              style={{ backgroundColor: warna }}
            >
              <CategoryIcon name={icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {toTitleCase(nama) || (isEn ? 'Category preview' : 'Pratinjau kategori')}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {isEn ? 'Preview' : 'Tampilan sementara'} ·{' '}
                {jenis === 'masuk' ? (isEn ? 'Income' : 'Pemasukan') : isEn ? 'Expense' : 'Pengeluaran'}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase shrink-0">
            {warna}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder={isEn ? 'Category name' : 'Nama kategori'}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
          />
          <SelectId
            value={jenis}
            onChange={(v) => setJenis(v as CategoryKind)}
            ariaLabel={isEn ? 'Category type' : 'Jenis kategori'}
            className="sm:w-44"
            options={[
              { value: 'keluar', label: isEn ? 'Expense' : 'Pengeluaran' },
              { value: 'masuk', label: isEn ? 'Income' : 'Pemasukan' },
            ]}
          />
        </div>

        {/* Pilihan Warna */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              {isEn ? 'Color' : 'Warna'}
            </p>
            <span className="text-[11px] font-mono text-[var(--color-text-muted)] uppercase">
              {warna}
            </span>
          </div>
          <ColorPalettePicker value={warna} onChange={setWarna} isEn={isEn} />
        </div>

        {/* Pilihan Ikon */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            {isEn ? 'Icon' : 'Ikon'}
          </p>
          <IconGridPicker value={icon} onChange={setIcon} />
        </div>

        <button
          type="submit"
          disabled={adding}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {adding ? (isEn ? 'Adding...' : 'Menambahkan...') : isEn ? 'Add' : 'Tambah'}
        </button>
      </form>

      {/* Daftar Kategori */}
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { title: isEn ? 'Expenses' : 'Pengeluaran', items: keluarCats, accent: 'text-[var(--color-expense)]' },
          { title: isEn ? 'Income' : 'Pemasukan', items: masukCats, accent: 'text-[var(--color-income)]' },
        ].map((group) => (
          <section
            key={group.title}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3"
          >
            <h2 className={`text-base font-bold ${group.accent}`}>{group.title}</h2>
            <ul className="divide-y divide-[var(--color-border)]">
              {group.items.map((c) => {
                const catColor = c.warna ?? '#0F766E';
                return (
                  <li key={c.id} className="py-2.5">
                    {editingId === c.id ? (
                      <div className="space-y-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--color-border)] bg-[var(--color-card)]/60 px-2.5 py-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="h-8 w-8 shrink-0 rounded-xl inline-flex items-center justify-center text-white transition-colors"
                              style={{ backgroundColor: editingWarna }}
                            >
                              <CategoryIcon name={editingIcon} className="h-4 w-4" />
                            </span>
                            <span className="text-sm font-medium truncate">
                              {toTitleCase(editingName) || (isEn ? 'Category name' : 'Nama kategori')}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase shrink-0">
                            {editingWarna}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="flex-1 min-h-[40px] rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(c.id)}
                            aria-label="Simpan kategori"
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-[var(--color-primary)] text-white cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Batal edit"
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <ColorPalettePicker value={editingWarna} onChange={setEditingWarna} size="sm" isEn={isEn} />

                        <IconGridPicker value={editingIcon} onChange={setEditingIcon} size="sm" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-8 w-8 shrink-0 rounded-xl inline-flex items-center justify-center text-white"
                            style={{ backgroundColor: catColor }}
                          >
                            <CategoryIcon name={c.icon} className="h-4 w-4" />
                          </span>
                          <span className="text-sm font-medium truncate">{c.nama}</span>
                        </div>
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(c.id);
                              setEditingName(c.nama);
                              setEditingWarna(catColor);
                              setEditingIcon(c.icon ?? 'Tag');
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
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
