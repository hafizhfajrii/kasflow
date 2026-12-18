import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
    }
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ ok: true, db: 'preview', ts: new Date().toISOString() });
  }

  try {
    const admin = createAdminSupabaseClient();
    const { error } = await admin.from('profiles').select('id').limit(1);
    if (error) {
      return NextResponse.json(
        { ok: false, db: 'error', error: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, db: 'connected', ts: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, db: 'error', error: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
