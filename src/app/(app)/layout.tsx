import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { createServerSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';

async function AuthenticatedShell({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return (
      <AppShell userName="demo_lokal">
        <div className="mb-4 rounded-xl border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 px-4 py-2.5 text-xs text-[var(--color-text)]">
          <strong>Mode Pratinjau Lokal:</strong> Supabase belum dihubungkan (<code>.env.local</code> kosong). Kamu bisa cek tampilan Harian, Bisnis, Pengaturan, dan tema.
        </div>
        {children}
      </AppShell>
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/masuk');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('nama')
    .eq('id', user.id)
    .maybeSingle();

  const userName = profile?.nama ?? (user.user_metadata?.nama as string | undefined) ?? 'pengguna';

  return <AppShell userName={userName}>{children}</AppShell>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-bg)]" />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
