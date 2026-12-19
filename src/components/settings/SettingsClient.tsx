'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Download,
  Globe,
  Laptop,
  Loader2,
  LogOut,
  Palette,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { formatDeviceLabel } from '@/lib/auth/device-label';
import { setAppLocale, useLanguage, type AppLocale } from '@/lib/i18n/language';
import {
  changePassword,
  deleteOwnAccount,
  listActiveSessions,
  resetUserDatabase,
  revokeSession,
  signOutCurrent,
  type SessionInfo,
} from '@/app/(auth)/actions';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

type SettingsClientProps = {
  userName: string;
  initialSessions: SessionInfo[];
  isPreview?: boolean;
};

export function SettingsClient({ userName, initialSessions, isPreview = false }: SettingsClientProps) {
  const router = useRouter();
  const locale = useLanguage();
  const isEn = locale === 'en';
  const [sessions, setSessions] = useState<SessionInfo[]>(initialSessions);
  const [loadingSessions, setLoadingSessions] = useState(!isPreview && initialSessions.length === 0);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      queueMicrotask(() => setIsInstalled(true));
    }

    function handleBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    }
    function handleAppInstalled() {
      setInstallPrompt(null);
      setIsInstalled(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }

  useEffect(() => {
    if (isPreview || initialSessions.length > 0) return;
    let active = true;
    listActiveSessions()
      .then((rows) => {
        if (active) setSessions(rows);
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });
    return () => {
      active = false;
    };
  }, [isPreview, initialSessions.length]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [resetConfirmInput, setResetConfirmInput] = useState('');
  const [resetMessage, setResetMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
    if (revokingId) return;
    setRevokingId(id);
    try {
      const res = await revokeSession(id);
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
      }
    } finally {
      setRevokingId(null);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOutCurrent();
      router.push('/masuk');
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  async function handleResetDatabase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResetMessage(null);
    if (isPreview) {
      if (resetConfirmInput.trim().toUpperCase() !== 'RESET') {
        setResetMessage({
          type: 'err',
          text: isEn ? 'Type RESET to confirm.' : 'Ketik RESET untuk konfirmasi.',
        });
        return;
      }
      localStorage.removeItem('kasflow-harian-preview-v1');
      localStorage.removeItem('kasflow-bisnis-preview-v1');
      setResetConfirmInput('');
      setResetMessage({
        type: 'ok',
        text: isEn ? 'Local data has been reset.' : 'Data lokal berhasil direset.',
      });
      window.location.reload();
      return;
    }

    const res = await resetUserDatabase(resetConfirmInput);
    if (!res.ok) {
      setResetMessage({
        type: 'err',
        text: res.error ?? (isEn ? 'Failed to reset database.' : 'Gagal mereset database.'),
      });
      return;
    }
    setResetConfirmInput('');
    setResetMessage({
      type: 'ok',
      text: isEn ? 'Database has been reset.' : 'Database berhasil direset.',
    });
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
    <div className="mx-auto max-w-2xl space-y-6">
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

      {/* Install Aplikasi (PWA) */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Download className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-base font-bold">{isEn ? 'Install App' : 'Pasang Aplikasi'}</h2>
        </div>

        {isInstalled ? (
          <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-income)]/10 px-3.5 py-2.5 text-sm font-medium text-[var(--color-income)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {isEn
                ? 'KasFlow is already installed on this device.'
                : 'KasFlow sudah terpasang di perangkat ini.'}
            </span>
          </div>
        ) : installPrompt ? (
          <button
            type="button"
            onClick={handleInstallApp}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            {isEn ? 'Install App' : 'Install Aplikasi'}
          </button>
        ) : (
          <div className="space-y-1.5 text-xs text-[var(--color-text-muted)] leading-relaxed">
            <p>
              {isEn
                ? 'KasFlow runs as a PWA (no separate APK needed) and can be installed directly from your browser:'
                : 'KasFlow dapat dipasang langsung dari browser di HP maupun laptop (tanpa perlu file APK terpisah):'}
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <span className="font-semibold text-[var(--color-text)]">Android / Chrome:</span>{' '}
                {isEn ? 'Menu (⋮) → Install app / Add to Home screen' : 'Menu (⋮) → Install aplikasi / Tambahkan ke layar utama'}
              </li>
              <li>
                <span className="font-semibold text-[var(--color-text)]">iPhone / Safari:</span>{' '}
                {isEn ? 'Share button → Add to Home Screen' : 'Tombol Bagikan → Tambah ke Layar Utama'}
              </li>
              <li>
                <span className="font-semibold text-[var(--color-text)]">Laptop / Chrome & Edge:</span>{' '}
                {isEn ? 'Click the Install icon on the right side of the address bar' : 'Klik ikon Install di sebelah kanan address bar'}
              </li>
            </ul>
          </div>
        )}
      </section>

      {/* Ganti Password */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-base font-bold">{isEn ? 'Change Password' : 'Ganti Password'}</h2>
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
              {isEn ? 'Current password' : 'Password lama'}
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
              {isEn ? 'New password (min. 8 characters)' : 'Password baru (min. 8 karakter)'}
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
            {isEn ? 'Sign out from all other devices' : 'Keluarkan dari semua perangkat lain'}
          </label>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            {isEn ? 'Save Password' : 'Simpan Password'}
          </button>
        </form>
      </section>

      {/* Perangkat Aktif */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-base font-bold">
              {isEn ? 'Signed-in Devices' : 'Perangkat yang Sedang Masuk'}
            </h2>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 text-xs font-semibold hover:bg-[var(--color-bg)] disabled:opacity-60 cursor-pointer"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            {signingOut ? (isEn ? 'Signing out...' : 'Keluar...') : isEn ? 'Sign Out' : 'Keluar'}
          </button>
        </div>

        {loadingSessions ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {isEn ? 'Loading active sessions...' : 'Memuat sesi perangkat...'}
          </p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            {isEn ? 'No active device sessions recorded.' : 'Belum ada catatan sesi perangkat.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{formatDeviceLabel(s.device_label)}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {isEn ? 'Last active:' : 'Terakhir aktif:'}{' '}
                    {new Date(s.last_active_at).toLocaleString(isEn ? 'en-US' : 'id-ID')}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={revokingId === s.id}
                  onClick={() => handleRevoke(s.id)}
                  className="min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-expense)] hover:bg-[var(--color-expense)]/10 disabled:opacity-60 cursor-pointer"
                >
                  {revokingId === s.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {revokingId === s.id
                    ? isEn
                      ? 'Ending...'
                      : 'Mengakhiri...'
                    : isEn
                      ? 'End Session'
                      : 'Akhiri Sesi'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Reset Database */}
      <section className="rounded-2xl border border-[var(--color-warning)]/40 bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[var(--color-warning)]">
          <RotateCcw className="h-4 w-4" />
          <h2 className="text-base font-bold">{isEn ? 'Reset Database' : 'Reset Database'}</h2>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          {isEn
            ? 'Clears all transactions and custom data while keeping your account active.'
            : 'Menghapus seluruh catatan transaksi dan data kustom, sementara akun tetap dipertahankan.'}
        </p>
        {resetMessage && (
          <p
            className={`text-sm ${
              resetMessage.type === 'ok' ? 'text-[var(--color-income)]' : 'text-[var(--color-expense)]'
            }`}
          >
            {resetMessage.text}
          </p>
        )}
        <form onSubmit={handleResetDatabase} className="flex flex-col sm:flex-row gap-2">
          <input
            type={isPreview ? 'text' : 'password'}
            required
            placeholder={
              isPreview
                ? isEn
                  ? 'Type RESET to confirm'
                  : 'Ketik RESET untuk konfirmasi'
                : isEn
                  ? 'Confirm current password'
                  : 'Konfirmasi password saat ini'
            }
            value={resetConfirmInput}
            onChange={(e) => setResetConfirmInput(e.target.value)}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
          />
          <button
            type="submit"
            disabled={isPreview && resetConfirmInput.trim().toUpperCase() !== 'RESET'}
            className="min-h-[44px] rounded-xl bg-[var(--color-warning)] px-4 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            {isEn ? 'Reset Database' : 'Reset Database'}
          </button>
        </form>
      </section>

      {/* Hapus Akun */}
      <section className="rounded-2xl border border-[var(--color-expense)]/30 bg-[var(--color-card)] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[var(--color-expense)]">
          <Trash2 className="h-4 w-4" />
          <h2 className="text-base font-bold">{isEn ? 'Delete Account' : 'Hapus Akun'}</h2>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          {isEn
            ? 'Deleting your account permanently removes all personal data and business memberships.'
            : 'Menghapus akun akan menghapus seluruh data Harian dan keanggotaan Anda secara permanen.'}
        </p>
        {deleteError && <p className="text-sm text-[var(--color-expense)]">{deleteError}</p>}
        <form onSubmit={handleDeleteAccount} className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            required
            placeholder={isEn ? 'Confirm current password' : 'Konfirmasi password saat ini'}
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[var(--color-expense)] px-4 text-sm font-semibold text-white cursor-pointer"
          >
            {isEn ? 'Delete Account' : 'Hapus Akun'}
          </button>
        </form>
      </section>
    </div>
  );
}
