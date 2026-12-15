import Link from 'next/link';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold">Tidak ada koneksi</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          KasFlow membutuhkan koneksi internet. Periksa jaringan Anda lalu coba lagi.
        </p>
        <Link
          href="/harian"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
        >
          Coba Lagi
        </Link>
      </div>
    </div>
  );
}
