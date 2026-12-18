import { listActiveSessions } from '@/app/(auth)/actions';
import { createServerSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/server';
import { SettingsClient } from '@/components/settings/SettingsClient';

export default async function PengaturanPage() {
  if (!isSupabaseConfigured()) {
    return <SettingsClient userName="demo_lokal" initialSessions={[]} isPreview={true} />;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase.from('profiles').select('nama').eq('id', user.id).maybeSingle()
    : { data: null };

  const sessions = await listActiveSessions();
  const userName = profile?.nama ?? (user?.user_metadata?.nama as string | undefined) ?? 'pengguna';

  return <SettingsClient userName={userName} initialSessions={sessions} />;
}
