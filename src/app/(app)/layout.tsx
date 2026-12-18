import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { createServerSupabaseClient, getCachedServerUser, isSupabaseConfigured } from '@/lib/supabase/server';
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
          <AppShell userName="demo_lokal" isPreview={true}>
            {children}
          </AppShell>
        </HarianProvider>
      </BisnisProvider>
    );
  }

  const user = await getCachedServerUser();

  if (!user) {
    redirect('/masuk');
  }

  const supabase = await createServerSupabaseClient();
  const [{ data: profile }, harianData] = await Promise.all([
    supabase.from('profiles').select('nama').eq('id', user.id).maybeSingle(),
    fetchHarianDataset(user.id),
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
