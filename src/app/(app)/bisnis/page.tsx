'use client';

import Link from 'next/link';
import { Store } from 'lucide-react';
import { useBisnis } from '@/components/bisnis/BisnisProvider';
import { BisnisDashboard } from '@/components/bisnis/BisnisDashboard';

export default function BisnisPage() {
  const { business } = useBisnis();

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

  return <BisnisDashboard />;
}
