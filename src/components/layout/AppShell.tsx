'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  LayoutDashboard,
  Package,
  PieChart,
  Plus,
  Receipt,
  Settings,
  ShoppingBag,
  Store,
  Tags,
  Wallet,
  Boxes,
  X,
} from 'lucide-react';
import { ThemeSync } from './ThemeToggle';
import { useBisnisOptional } from '@/components/bisnis/BisnisProvider';

const QuickRecordModal = dynamic(
  () => import('@/components/harian/QuickRecordModal').then((m) => m.QuickRecordModal),
  { ssr: false }
);
import { canAccessTab } from '@/lib/bisnis/permissions';
import { useLanguage } from '@/lib/i18n/language';
import { touchCurrentSession } from '@/app/(auth)/actions';

type Space = 'harian' | 'bisnis';

const AppUserContext = createContext<{ userName: string; isPreview: boolean }>({
  userName: 'demo_lokal',
  isPreview: false,
});

export function useAppUser() {
  return useContext(AppUserContext);
}

type AppShellProps = {
  activeSpace?: Space;
  userName: string;
  isPreview?: boolean;
  children: ReactNode;
};

export function AppShell({ activeSpace, userName, isPreview = false, children }: AppShellProps) {
  const pathname = usePathname();
  const [quickOpen, setQuickOpen] = useState(false);
  const bisnis = useBisnisOptional();
  const locale = useLanguage();
  const isEn = locale === 'en';

  useEffect(() => {
    if (isPreview || typeof window === 'undefined') return;
    const key = 'kasflow-session-touched';
    const last = Number(sessionStorage.getItem(key) || '0');
    if (Date.now() - last < 5 * 60 * 1000) return;
    sessionStorage.setItem(key, String(Date.now()));
    touchCurrentSession().catch(() => {
      // Ignore background heartbeat failures
    });
  }, [isPreview]);

  const currentSpace: Space =
    activeSpace ?? (pathname.startsWith('/bisnis') ? 'bisnis' : 'harian');

  const bisnisNav = (() => {
    const base = [{ href: '/bisnis', label: 'Dashboard', icon: LayoutDashboard, tab: 'dashboard' as const }];
    if (!bisnis?.business) {
      return [
        ...base,
        { href: '/bisnis/pengaturan', label: 'Buat Usaha', icon: Store, tab: 'dashboard' as const },
      ];
    }
    const candidates = [
      { href: '/bisnis', label: 'Dashboard', icon: LayoutDashboard, tab: 'dashboard' as const },
      { href: '/bisnis/penjualan', label: 'Penjualan', icon: ShoppingBag, tab: 'penjualan' as const },
      { href: '/bisnis/pengeluaran', label: 'Pengeluaran', icon: Receipt, tab: 'pengeluaran' as const },
      { href: '/bisnis/produk', label: 'Produk', icon: Package, tab: 'produk' as const },
      { href: '/bisnis/stok', label: 'Stok', icon: Boxes, tab: 'stok' as const },
      { href: '/bisnis/laporan', label: 'Laporan', icon: BarChart3, tab: 'laporan' as const },
    ].filter((item) => canAccessTab(bisnis.currentMember, item.tab));

    if (bisnis.currentMember.peran === 'owner') {
      candidates.push({
        href: '/bisnis/pengaturan',
        label: 'Kelola Usaha',
        icon: Store,
        tab: 'dashboard',
      });
    }
    return candidates;
  })();

  const navItems =
    currentSpace === 'harian'
      ? [
          { href: '/harian/transaksi', label: isEn ? 'Transactions' : 'Transaksi', icon: ArrowLeftRight },
          { href: '/harian', label: isEn ? 'Summary' : 'Ringkasan', icon: PieChart },
          { href: '/harian/kategori', label: isEn ? 'Categories' : 'Kategori', icon: Tags },
          { href: '/pengaturan', label: isEn ? 'Settings' : 'Pengaturan', icon: Settings },
        ]
      : [
          ...bisnisNav,
          { href: '/pengaturan', label: isEn ? 'Account' : 'Akun', icon: Settings },
        ];

  const appUserValue = useMemo(
    () => ({ userName, isPreview }),
    [userName, isPreview]
  );

  return (
    <AppUserContext.Provider value={appUserValue}>
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text)] overflow-x-hidden">
      <ThemeSync />
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-card)]/95 backdrop-blur">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-2 font-bold text-lg tracking-tight text-[var(--color-primary)]">
              <img src="/icons/icon.svg" alt="" className="h-6 w-6 rounded-md" />
              <span>KasFlow</span>
            </span>
            <nav
              aria-label="Pengalih ruang"
              className="hidden md:inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
            >
              <Link
                href="/harian"
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  currentSpace === 'harian'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                {isEn ? 'Personal' : 'Harian'}
              </Link>
              <Link
                href="/bisnis"
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  currentSpace === 'bisnis'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" />
                {isEn ? 'Business' : 'Bisnis'}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 md:gap-4">
            {/* Mobile space switcher on the right */}
            <nav
              aria-label="Pengalih ruang mobile"
              className="md:hidden inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1"
            >
              <Link
                href="/harian"
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  currentSpace === 'harian'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                {isEn ? 'Personal' : 'Harian'}
              </Link>
              <Link
                href="/bisnis"
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  currentSpace === 'bisnis'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" />
                {isEn ? 'Business' : 'Bisnis'}
              </Link>
            </nav>

            <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-muted)]">
              @{userName}
            </span>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="hidden md:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isEn ? 'Record' : 'Catat'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-56 shrink-0 flex-col gap-1 border-r border-[var(--color-border)] bg-[var(--color-card)] p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-[44px] flex items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 w-full p-4 pb-24 md:p-6 md:pb-6">
          {isPreview && (
            <div className="mb-4 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 px-4 py-2.5 text-xs text-[var(--color-text)]">
              {isEn ? (
                <>
                  <strong>Local Preview Mode:</strong> Supabase is not connected yet (
                  <code>.env.local</code> is empty). Data is stored temporarily in your browser.
                </>
              ) : (
                <>
                  <strong>Mode Pratinjau Lokal:</strong> Supabase belum dihubungkan (
                  <code>.env.local</code> kosong). Data disimpan sementara di browser.
                </>
              )}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation with Center Circular Catat Button */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-card)]/95 backdrop-blur-md shadow-[0_-4px_24px_rgba(0,0,0,0.12)] px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        {(() => {
          const half = Math.ceil(navItems.length / 2);
          const renderItem = (item: (typeof navItems)[number]) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 min-w-0 min-h-[46px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[10px] leading-tight transition-colors ${
                  active
                    ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] font-medium'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          };

          return (
            <div className="flex items-center gap-1">
              {navItems.slice(0, half).map(renderItem)}

              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                aria-label="Catat transaksi"
                className="-mt-6 mx-1 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-lg shadow-[var(--color-primary)]/30 ring-4 ring-[var(--color-bg)] hover:bg-[var(--color-primary-hover)] active:scale-95 transition-transform cursor-pointer"
              >
                <Plus className="h-6 w-6" />
              </button>

              {navItems.slice(half).map(renderItem)}
            </div>
          );
        })()}
      </nav>

      {/* Quick Action Modal */}
      {currentSpace === 'harian' ? (
        quickOpen && <QuickRecordModal open={quickOpen} onClose={() => setQuickOpen(false)} />
      ) : (
        quickOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pilih jenis catatan"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold">Catat di Ruang Bisnis</h2>
                <button
                  type="button"
                  onClick={() => setQuickOpen(false)}
                  aria-label="Tutup"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mb-3">
                Pilih pencatatan cepat di Ruang Bisnis:
              </p>
              <div className="grid gap-2">
                {(!bisnis?.business || canAccessTab(bisnis.currentMember, 'penjualan')) && (
                  <Link
                    href="/bisnis/penjualan"
                    onClick={() => setQuickOpen(false)}
                    className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold hover:border-[var(--color-primary)]"
                  >
                    <ShoppingBag className="h-4 w-4 text-[var(--color-income)]" />
                    Catat Penjualan
                  </Link>
                )}
                {(!bisnis?.business || canAccessTab(bisnis.currentMember, 'pengeluaran')) && (
                  <Link
                    href="/bisnis/pengeluaran"
                    onClick={() => setQuickOpen(false)}
                    className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold hover:border-[var(--color-primary)]"
                  >
                    <Receipt className="h-4 w-4 text-[var(--color-expense)]" />
                    Catat Pengeluaran
                  </Link>
                )}
                {(!bisnis?.business || canAccessTab(bisnis.currentMember, 'stok')) && (
                  <Link
                    href="/bisnis/stok"
                    onClick={() => setQuickOpen(false)}
                    className="min-h-[44px] flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold hover:border-[var(--color-primary)]"
                  >
                    <Boxes className="h-4 w-4 text-[var(--color-primary)]" />
                    Beli Stok Barang
                  </Link>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
    </AppUserContext.Provider>
  );
}
