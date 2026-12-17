'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { signInWithUsername, signUpWithUsername } from '@/app/(auth)/actions';

type AuthFormProps = {
  mode: 'login' | 'register';
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const deviceLabel =
      typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 60) : 'Perangkat Web';

    const result = isRegister
      ? await signUpWithUsername({ nama, password, deviceLabel })
      : await signInWithUsername({ nama, password, deviceLabel });

    setLoading(false);

    if (!result.ok) {
      setError(result.error ?? 'Terjadi kesalahan. Silakan coba lagi.');
      return;
    }

    router.push('/harian/transaksi');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-[var(--color-bg)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)]">
            <img src="/icons/icon.svg" alt="" className="h-6 w-6 rounded-md" />
            <span>KasFlow</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-text)]">
            {isRegister ? 'Buat Akun Baru' : 'Masuk ke KasFlow'}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {isRegister
              ? 'Cukup pakai nama pengguna dan password, tanpa email.'
              : 'Masuk dengan nama pengguna dan password Anda.'}
          </p>
        </div>

        {isRegister && (
          <div className="mb-5 flex gap-3 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-3.5 text-xs leading-relaxed text-[var(--color-text)]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-warning)] mt-0.5" />
            <p>
              Tanpa email, password yang lupa tidak bisa dipulihkan sendiri. Password staf dapat
              di-reset oleh Owner usaha.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[var(--color-expense)]/30 bg-[var(--color-expense)]/10 px-3.5 py-2.5 text-sm text-[var(--color-expense)]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="nama"
              className="block text-sm font-medium text-[var(--color-text)] mb-1.5"
            >
              Nama pengguna
            </label>
            <input
              id="nama"
              name="nama"
              type="text"
              autoComplete="username"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="contoh: budi_malang"
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[var(--color-text)] mb-1.5"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isRegister ? 'Daftar & Masuk' : 'Masuk'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-[var(--color-text-muted)]">
          {isRegister ? (
            <>
              Sudah punya akun?{' '}
              <Link href="/masuk" className="font-semibold text-[var(--color-primary)] hover:underline">
                Masuk di sini
              </Link>
            </>
          ) : (
            <>
              Belum punya akun?{' '}
              <Link href="/daftar" className="font-semibold text-[var(--color-primary)] hover:underline">
                Daftar sekarang
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
