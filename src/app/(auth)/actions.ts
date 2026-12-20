'use server';

import { cookies, headers } from 'next/headers';
import { createServerSupabaseClient, getCachedServerUser, isSupabaseConfigured } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { passwordSchema, validateAuthInput } from '@/lib/auth/credentials';
import { formatDeviceLabel } from '@/lib/auth/device-label';
import { DEFAULT_HARIAN_CATEGORIES } from '@/lib/harian/defaults';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from '@/lib/auth/rate-limit';

export type ActionResult = {
  ok: boolean;
  error?: string;
};

export type SessionInfo = {
  id: string;
  device_label: string;
  last_active_at: string;
  created_at: string;
};

const SESSION_COOKIE_NAME = 'kasflow_sid';

async function recordNewUserSession(
  server: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  userId: string,
  fallbackUa?: string
): Promise<void> {
  const deviceLabel = await resolveSessionDeviceLabel(fallbackUa);
  const insertOp = server.from('user_sessions')?.insert({
    user_id: userId,
    device_label: deviceLabel,
  });
  if (!insertOp) return;

  try {
    if (typeof insertOp.select === 'function') {
      const { data } = await insertOp.select('id').single();
      if (data?.id) {
        const cookieStore = await cookies();
        cookieStore.set(SESSION_COOKIE_NAME, String(data.id), {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 365,
        });
      }
    } else {
      await insertOp;
    }
  } catch {
    // Non-fatal in unit tests or if cookies are unavailable
  }
}

export async function touchCurrentSession(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const user = await getCachedServerUser();
  if (!user) return;

  const now = new Date().toISOString();
  const server = await createServerSupabaseClient();

  try {
    const cookieStore = await cookies();
    const sid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (sid) {
      await server
        .from('user_sessions')
        .update({ last_active_at: now })
        .eq('id', sid)
        .eq('user_id', user.id)
        .is('revoked_at', null);
      return;
    }

    // Fallback for sessions created before kasflow_sid cookie existed
    const { data: latest } = await server
      .from('user_sessions')
      .select('id')
      .eq('user_id', user.id)
      .is('revoked_at', null)
      .order('last_active_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latest?.id) {
      await server
        .from('user_sessions')
        .update({ last_active_at: now })
        .eq('id', latest.id)
        .eq('user_id', user.id);
      cookieStore.set(SESSION_COOKIE_NAME, String(latest.id), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
  } catch {
    // Non-fatal background activity update
  }
}

async function resolveSessionDeviceLabel(fallbackUa?: string): Promise<string> {
  try {
    const h = await headers();
    const ua = fallbackUa && fallbackUa !== 'Perangkat Web' ? fallbackUa : h.get('user-agent');
    const city = h.get('x-vercel-ip-city');
    return formatDeviceLabel(ua, city);
  } catch {
    return formatDeviceLabel(fallbackUa);
  }
}

export async function signUpWithUsername(input: {
  nama: string;
  password: string;
  deviceLabel?: string;
}): Promise<ActionResult> {
  const validated = validateAuthInput(input.nama, input.password);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase belum dihubungkan (.env.local belum diisi).' };
  }

  const admin = createAdminSupabaseClient();

  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('nama', validated.nama)
    .maybeSingle();

  if (existing) {
    return { ok: false, error: 'Nama sudah dipakai, coba nama lain.' };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: validated.email,
    password: validated.password,
    email_confirm: true,
    user_metadata: { nama: validated.nama },
  });

  if (createError || !created.user) {
    return { ok: false, error: 'Gagal membuat akun. Coba lagi.' };
  }

  const { error: profileError } = await admin.from('profiles').insert({
    id: created.user.id,
    nama: validated.nama,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: 'Nama sudah dipakai, coba nama lain.' };
  }

  // Seed default personal categories once at signup to avoid concurrent seeding races
  await admin.from('categories')?.insert(
    DEFAULT_HARIAN_CATEGORIES.map((c) => ({
      ...c,
      user_id: created.user.id,
      space: 'harian',
      created_by: created.user.id,
    }))
  );

  const server = await createServerSupabaseClient();
  const { error: signInError } = await server.auth.signInWithPassword({
    email: validated.email,
    password: validated.password,
  });

  if (signInError) {
    return { ok: false, error: 'Akun dibuat, tetapi gagal masuk otomatis. Silakan masuk manual.' };
  }

  await recordNewUserSession(server, created.user.id, input.deviceLabel);

  return { ok: true };
}

export async function signInWithUsername(input: {
  nama: string;
  password: string;
  deviceLabel?: string;
}): Promise<ActionResult> {
  const validated = validateAuthInput(input.nama, input.password);
  if (!validated.ok) {
    return { ok: false, error: 'Nama atau password salah.' };
  }
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Supabase belum dihubungkan (.env.local belum diisi).' };
  }

  const rateKey = `login:${validated.nama}`;
  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    const minutes = Math.ceil(limit.retryAfterSeconds / 60);
    return {
      ok: false,
      error: `Terlalu banyak percobaan masuk. Coba lagi dalam ${minutes} menit.`,
    };
  }

  const server = await createServerSupabaseClient();
  const { data, error } = await server.auth.signInWithPassword({
    email: validated.email,
    password: validated.password,
  });

  if (error || !data.user) {
    recordLoginFailure(rateKey);
    return { ok: false, error: 'Nama atau password salah.' };
  }

  clearLoginFailures(rateKey);

  await recordNewUserSession(server, data.user.id, input.deviceLabel);

  return { ok: true };
}

export async function signOutCurrent(): Promise<ActionResult> {
  const server = await createServerSupabaseClient();
  const { error } = await server.auth.signOut();
  if (error) {
    return { ok: false, error: 'Gagal keluar dari akun.' };
  }
  try {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // Ignore outside request context
  }
  return { ok: true };
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  signOutOthers: boolean;
}): Promise<ActionResult> {
  const parsedNew = passwordSchema.safeParse(input.newPassword);
  if (!parsedNew.success) {
    return { ok: false, error: parsedNew.error.issues[0]?.message ?? 'Password baru tidak valid.' };
  }

  const server = await createServerSupabaseClient();
  const {
    data: { user },
  } = await server.auth.getUser();

  if (!user || !user.email) {
    return { ok: false, error: 'Sesi tidak ditemukan. Silakan masuk kembali.' };
  }

  const { error: verifyError } = await server.auth.signInWithPassword({
    email: user.email,
    password: input.currentPassword,
  });

  if (verifyError) {
    return { ok: false, error: 'Password lama salah.' };
  }

  const { error: updateError } = await server.auth.updateUser({
    password: parsedNew.data,
  });

  if (updateError) {
    return { ok: false, error: 'Gagal memperbarui password.' };
  }

  if (input.signOutOthers) {
    await server.auth.signOut({ scope: 'others' });
  }

  return { ok: true };
}

export async function listActiveSessions(userId?: string): Promise<SessionInfo[]> {
  if (!isSupabaseConfigured()) return [];
  const resolvedUserId = userId ?? (await getCachedServerUser())?.id;
  if (!resolvedUserId) return [];

  const server = await createServerSupabaseClient();
  const { data } = await server
    .from('user_sessions')
    .select('id, device_label, last_active_at, created_at')
    .eq('user_id', resolvedUserId)
    .is('revoked_at', null)
    .order('last_active_at', { ascending: false });

  return (data as SessionInfo[]) ?? [];
}

export async function revokeSession(sessionId: string): Promise<ActionResult> {
  const server = await createServerSupabaseClient();
  const {
    data: { user },
  } = await server.auth.getUser();

  if (!user) {
    return { ok: false, error: 'Sesi tidak ditemukan.' };
  }

  const { error } = await server
    .from('user_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', sessionId)
    .eq('user_id', user.id);

  if (error) {
    return { ok: false, error: 'Gagal mengakhiri sesi perangkat.' };
  }

  return { ok: true };
}

export async function deleteOwnAccount(currentPassword: string): Promise<ActionResult> {
  const server = await createServerSupabaseClient();
  const {
    data: { user },
  } = await server.auth.getUser();

  if (!user || !user.email) {
    return { ok: false, error: 'Sesi tidak ditemukan.' };
  }

  const { error: verifyError } = await server.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    return { ok: false, error: 'Password salah. Penghapusan akun dibatalkan.' };
  }

  const admin = createAdminSupabaseClient();
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return { ok: false, error: 'Gagal menghapus akun.' };
  }

  await server.auth.signOut();
  return { ok: true };
}

export async function resetUserDatabase(currentPassword?: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: true };
  }

  const server = await createServerSupabaseClient();
  const {
    data: { user },
  } = await server.auth.getUser();

  if (!user || !user.email) {
    return { ok: false, error: 'Sesi tidak ditemukan.' };
  }

  if (!currentPassword) {
    return { ok: false, error: 'Masukkan password saat ini untuk konfirmasi reset.' };
  }

  const { error: verifyError } = await server.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    return { ok: false, error: 'Password salah. Reset data dibatalkan.' };
  }

  const now = new Date().toISOString();
  await Promise.all([
    server
      .from('transactions')
      .update({ deleted_at: now })
      .eq('user_id', user.id)
      .eq('space', 'harian')
      .is('deleted_at', null),
    server
      .from('categories')
      .update({ deleted_at: now })
      .eq('user_id', user.id)
      .eq('space', 'harian')
      .eq('is_default', false)
      .is('deleted_at', null),
    server
      .from('wallets')
      .update({ deleted_at: now })
      .eq('user_id', user.id)
      .eq('space', 'harian')
      .is('deleted_at', null),
  ]);

  return { ok: true };
}
