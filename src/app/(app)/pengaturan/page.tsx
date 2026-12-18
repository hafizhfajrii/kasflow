import { listActiveSessions } from '@/app/(auth)/actions';
import { createServerSupabaseClient, getCachedServerUser, isSupabaseConfigured } from '@/lib/supabase/server';
import { SettingsClient } from '@/components/settings/SettingsClient';

export default async function PengaturanPage() {
  if (!isSupabaseConfigured()) {
    return <SettingsClient userName="demo_lokal" initialSessions={[]} isPreview={true} />;
  }

  const user = await getCachedServerUser();
  if (!user) {
    return <SettingsClient userName="pengguna" initialSessions={[]} />;
  }

  const supabase = await createServerSupabaseClient();
  const [{ data: profile }, sessions] = await Promise.all([
    supabase.from('profiles').select('nama').eq('id', user.id).maybeSingle(),
    listActiveSessions(user.id),
  ]);

  const userName = profile?.nama ?? (user.user_metadata?.nama as string | undefined) ?? 'pengguna';

  return <SettingsClient userName={userName} initialSessions={sessions} />;
}
