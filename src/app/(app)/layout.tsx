import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { createServerSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { fetchHarianDataset } from '@/app/(app)/harian/actions';
import { AppShell } from '@/components/layout/AppShell';
import { HarianProvider } from '@/components/harian/HarianProvider';
import { BisnisProvider } from '@/components/bisnis/BisnisProvider';

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <BisnisProvider>
        <HarianProvider
          isPreview={true}
          initialData={{ wallets: [], categories: [], transactions: [] }}
        >
          <AppShell userName="demo_lokal">
            <div className="mb-4 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 px-4 py-2.5 text-xs text-[var(--color-text)]">
              <strong>Mode Pratinjau Lokal:</strong> Supabase belum dihubungkan (<code>.env.local</code> kosong). Data disimpan sementara di browser.
            </div>
            {children}
          </AppShell>
        </HarianProvider>
      </BisnisProvider>
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/masuk');
  }

  const [{ data: profile }, harianData] = await Promise.all([
    supabase.from('profiles').select('nama').eq('id', user.id).maybeSingle(),
    fetchHarianDataset(),
  ]);

  const userName = profile?.nama ?? (user.user_metadata?.nama as string | undefined) ?? 'pengguna';

  return (
    <BisnisProvider>
      <HarianProvider isPreview={false} initialData={harianData}>
        <AppShell userName={userName}>{children}</AppShell>
      </HarianProvider>
    </BisnisProvider>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-bg)]" />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
