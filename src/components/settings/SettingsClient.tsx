'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, Laptop, LogOut, Palette, ShieldCheck, Trash2 } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { setAppLocale, useLanguage, type AppLocale } from '@/lib/i18n/language';
import {
  changePassword,
  deleteOwnAccount,
  revokeSession,
  signOutCurrent,
  type SessionInfo,
} from '@/app/(auth)/actions';

type SettingsClientProps = {
  userName: string;
  initialSessions: SessionInfo[];
};

export function SettingsClient({ userName, initialSessions }: SettingsClientProps) {
  const router = useRouter();
  const locale = useLanguage();
  const isEn = locale === 'en';
  const [sessions, setSessions] = useState<SessionInfo[]>(initialSessions);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwMessage(null);
    const res = await changePassword({ currentPassword, newPassword, signOutOthers });
    if (!res.ok) {
      setPwMessage({ type: 'err', text: res.error ?? 'Gagal mengganti password.' });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPwMessage({ type: 'ok', text: 'Password berhasil diperbarui.' });
    router.refresh();
  }

  async function handleRevoke(id: string) {
    const res = await revokeSession(id);
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== id));
    }
  }

  async function handleSignOut() {
    await signOutCurrent();
    router.push('/masuk');
    router.refresh();
  }

  async function handleDeleteAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDeleteError(null);
    const res = await deleteOwnAccount(deletePassword);
    if (!res.ok) {
      setDeleteError(res.error ?? 'Gagal menghapus akun.');
      return;
    }
    router.push('/daftar');
    router.refresh();
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold">{isEn ? 'Account Settings' : 'Pengaturan Akun'}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          {isEn ? 'Signed in as' : 'Masuk sebagai'}{' '}
          <span className="font-semibold text-[var(--color-text)]">@{userName}</span>
        </p>
      </div>

      {/* Bahasa / Language */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-base font-bold">{isEn ? 'Language' : 'Bahasa'}</h2>
        </div>
        <div role="group" aria-label="Pilih bahasa" className="inline-flex flex-wrap gap-2">
          {(
            [
              { value: 'id', label: 'Indonesia' },
              { value: 'en', label: 'English' },
            ] as Array<{ value: AppLocale; label: string }>
          ).map((opt) => {
            const active = locale === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAppLocale(opt.value)}
                aria-pressed={active}
                className={`min-h-[44px] inline-flex items-center rounded-xl border px-4 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Tampilan & Tema */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-base font-bold">{isEn ? 'Appearance Theme' : 'Tema Tampilan'}</h2>
        </div>
        <ThemeToggle />
      </section>

      {/* Ganti Password */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-base font-bold">Ganti Password</h2>
        </div>

        {pwMessage && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-sm ${
              pwMessage.type === 'ok'
                ? 'bg-[var(--color-income)]/10 text-[var(--color-income)]'
                : 'bg-[var(--color-expense)]/10 text-[var(--color-expense)]'
            }`}
          >
            {pwMessage.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3">
          <div>
            <label htmlFor="current-password" className="block text-sm font-medium mb-1">
              Password lama
            </label>
            <input
              id="current-password"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-password" className="block text-sm font-medium mb-1">
              Password baru (min. 8 karakter)
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
            />
          </div>
          <label className="flex items-center gap-2.5 min-h-[44px] text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={signOutOthers}
              onChange={(e) => setSignOutOthers(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-primary)]"
            />
            Keluarkan dari semua perangkat lain
          </label>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            Simpan Password
          </button>
        </form>
      </section>

      {/* Perangkat Aktif */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-base font-bold">Perangkat yang Sedang Masuk</h2>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 text-xs font-semibold hover:bg-[var(--color-bg)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>

        {sessions.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">Belum ada catatan sesi perangkat.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.device_label}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Aktif: {new Date(s.last_active_at).toLocaleString('id-ID')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevoke(s.id)}
                  className="min-h-[44px] shrink-0 rounded-xl border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-expense)] hover:bg-[var(--color-expense)]/10 cursor-pointer"
                >
                  Akhiri Sesi
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Hapus Akun */}
      <section className="rounded-2xl border border-[var(--color-expense)]/30 bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[var(--color-expense)]">
          <Trash2 className="h-4 w-4" />
          <h2 className="text-base font-bold">Hapus Akun</h2>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          Menghapus akun akan menghapus seluruh data Harian dan keanggotaan Anda secara permanen.
        </p>
        {deleteError && <p className="text-sm text-[var(--color-expense)]">{deleteError}</p>}
        <form onSubmit={handleDeleteAccount} className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            required
            placeholder="Konfirmasi password saat ini"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--color-expense)] px-4 text-sm font-semibold text-white cursor-pointer"
          >
            Hapus Akun
          </button>
        </form>
      </section>
    </div>
  );
}
