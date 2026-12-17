'use client';

import Link from 'next/link';
import { Store } from 'lucide-react';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function BisnisPage() {
  const { business, enabledModules, currentMember } = useBisnis();

  if (!business) {
    return (
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 space-y-4 max-w-lg">
        <div className="flex items-center gap-2 text-[var(--color-primary)]">
          <Store className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[var(--color-text)]">Ruang Bisnis</h1>
        </div>
        <p className="text-sm text-[var(--color-text-muted)]">
          Kamu belum tergabung di usaha mana pun. Buat usaha baru untuk mulai mencatat produk, HPP, penjualan, dan arus kas bisnis.
        </p>
        <Link
          href="/bisnis/pengaturan"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
        >
          Buat Usaha Baru
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">{business.nama}</h1>
          <p className="text-sm text-[var(--color-text-muted)] capitalize">
            Usaha {business.jenis_usaha} · Peran: {currentMember.peran} · Modul aktif:{' '}
            {enabledModules.length > 0 ? enabledModules.join(', ') : 'Dasar saja'}
          </p>
        </div>
        {currentMember.peran === 'owner' && (
          <Link
            href="/bisnis/pengaturan"
            className="min-h-[44px] inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 text-sm font-semibold hover:bg-[var(--color-bg)]"
          >
            Kelola Usaha & Izin Staf
          </Link>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
        <p className="text-sm text-[var(--color-text-muted)]">
          Dashboard Bisnis, Laporan Laba Rugi, dan Arus Kas akan tampil di sini pada Tahap 5.
        </p>
      </div>
    </div>
  );
}
