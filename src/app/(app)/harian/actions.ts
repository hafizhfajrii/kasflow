'use server';

import { z } from 'zod';
import { createServerSupabaseClient, getCachedServerUser, isSupabaseConfigured } from '@/lib/supabase/server';
import { DEFAULT_HARIAN_CATEGORIES } from '@/lib/harian/defaults';
import {
  toTitleCase,
  type CategoryKind,
  type HarianCategory,
  type HarianTransaction,
  type HarianWallet,
  type TransactionKind,
  type WalletKind,
} from '@/lib/harian/calculations';

export type HarianDataset = {
  wallets: HarianWallet[];
  categories: HarianCategory[];
  transactions: HarianTransaction[];
};

const walletSchema = z.object({
  nama: z.string().trim().min(1, 'Nama dompet wajib diisi.').max(60),
  jenis: z.enum(['tunai', 'bank', 'ewallet']),
  saldo_awal: z.number().int().min(0, 'Saldo awal tidak boleh negatif.'),
});

const categorySchema = z.object({
  nama: z.string().trim().min(1, 'Nama kategori wajib diisi.').max(50),
  jenis: z.enum(['masuk', 'keluar']),
  warna: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0F766E'),
  icon: z.string().min(1).max(30).default('Tag'),
});

const transactionSchema = z.object({
  wallet_id: z.string().nullable().default(null),
  to_wallet_id: z.string().nullable().default(null),
  jenis: z.enum(['masuk', 'keluar', 'transfer']),
  nominal: z.number().int().positive('Nominal harus lebih dari 0.'),
  category_id: z.string().nullable(),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid.'),
  catatan: z.string().max(250).default(''),
  metode: z.string().max(40).nullable().optional(),
});

const seedingLocks = new Map<string, Promise<HarianCategory[]>>();

async function seedDefaultCategoriesOnce(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  userId: string
): Promise<HarianCategory[]> {
  const existingLock = seedingLocks.get(userId);
  if (existingLock) return existingLock;

  const task = (async () => {
    const { data: recheck } = await supabase
      .from('categories')
      .select('id, nama, jenis, warna, icon, is_default, deleted_at')
      .eq('user_id', userId)
      .eq('space', 'harian')
      .is('deleted_at', null)
      .order('created_at', { ascending: true });

    if (recheck && recheck.length > 0) {
      return recheck as HarianCategory[];
    }

    const seedRows = DEFAULT_HARIAN_CATEGORIES.map((c) => ({
      ...c,
      user_id: userId,
      space: 'harian',
      created_by: userId,
    }));
    const { data: inserted } = await supabase
      .from('categories')
      .insert(seedRows)
      .select('id, nama, jenis, warna, icon, is_default, deleted_at');
    return (inserted as HarianCategory[] | null) ?? [];
  })();

  seedingLocks.set(userId, task);
  try {
    return await task;
  } finally {
    seedingLocks.delete(userId);
  }
}

export async function fetchHarianDataset(userId?: string): Promise<HarianDataset> {
  if (!isSupabaseConfigured()) {
    return { wallets: [], categories: [], transactions: [] };
  }

  const resolvedUserId = userId ?? (await getCachedServerUser())?.id;
  if (!resolvedUserId) return { wallets: [], categories: [], transactions: [] };

  const supabase = await createServerSupabaseClient();
  const [{ data: categories }, { data: transactions }] = await Promise.all([
    supabase
      .from('categories')
      .select('id, nama, jenis, warna, icon, is_default, deleted_at')
      .eq('user_id', resolvedUserId)
      .eq('space', 'harian')
      .is('deleted_at', null)
      .order('created_at', { ascending: true }),
    supabase
      .from('transactions')
      .select('id, wallet_id, to_wallet_id, jenis, nominal, category_id, tanggal, catatan, metode, deleted_at')
      .eq('user_id', resolvedUserId)
      .eq('space', 'harian')
      .is('deleted_at', null)
      .order('tanggal', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const txList = (transactions as HarianTransaction[] | null) ?? [];
  let finalCategories = (categories as HarianCategory[] | null) ?? [];

  if (finalCategories.length === 0) {
    finalCategories = await seedDefaultCategoriesOnce(supabase, resolvedUserId);
  } else {
    // Auto-clean duplicate default categories caused by earlier concurrent seeding
    const usedCatIds = new Set(txList.map((t) => t.category_id).filter(Boolean));
    const seenDefaultKeys = new Map<string, HarianCategory>();
    const dupIdsToDelete: string[] = [];
    const deduped: HarianCategory[] = [];

    for (const cat of finalCategories) {
      if (!cat.is_default) {
        deduped.push(cat);
        continue;
      }
      const key = `${cat.jenis}:${cat.nama.trim().toLowerCase()}`;
      const kept = seenDefaultKeys.get(key);
      if (!kept) {
        seenDefaultKeys.set(key, cat);
        deduped.push(cat);
      } else if (!usedCatIds.has(cat.id)) {
        dupIdsToDelete.push(cat.id);
      } else if (!usedCatIds.has(kept.id)) {
        // Prefer the one referenced by transactions
        dupIdsToDelete.push(kept.id);
        const idx = deduped.indexOf(kept);
        if (idx !== -1) deduped[idx] = cat;
        seenDefaultKeys.set(key, cat);
      } else {
        deduped.push(cat);
      }
    }

    if (dupIdsToDelete.length > 0) {
      await supabase
        .from('categories')
        .update({ deleted_at: new Date().toISOString() })
        .in('id', dupIdsToDelete)
        .eq('user_id', resolvedUserId);
      finalCategories = deduped;
    }
  }

  return {
    wallets: [],
    categories: finalCategories,
    transactions: txList,
  };
}

export async function createHarianWallet(input: {
  nama: string;
  jenis: WalletKind;
  saldo_awal: number;
}): Promise<{ ok: boolean; wallet?: HarianWallet; error?: string }> {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Data dompet tidak valid.' };
  }
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'Mode pratinjau lokal.' };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { data, error } = await supabase
    .from('wallets')
    .insert({
      user_id: user.id,
      space: 'harian',
      nama: parsed.data.nama,
      jenis: parsed.data.jenis,
      saldo_awal: parsed.data.saldo_awal,
      created_by: user.id,
    })
    .select('id, nama, jenis, saldo_awal, deleted_at')
    .single();

  if (error || !data) {
    return { ok: false, error: 'Gagal menyimpan dompet.' };
  }
  return { ok: true, wallet: data as HarianWallet };
}

export async function softDeleteHarianWallet(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { error } = await supabase
    .from('wallets')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('space', 'harian');

  return error ? { ok: false, error: 'Gagal menghapus dompet.' } : { ok: true };
}

export async function createHarianCategory(input: {
  nama: string;
  jenis: CategoryKind;
  warna?: string;
  icon?: string;
}): Promise<{ ok: boolean; category?: HarianCategory; error?: string }> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Data kategori tidak valid.' };
  }
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: user.id,
      space: 'harian',
      nama: toTitleCase(parsed.data.nama),
      jenis: parsed.data.jenis,
      warna: parsed.data.warna,
      icon: parsed.data.icon,
      is_default: false,
      created_by: user.id,
    })
    .select('id, nama, jenis, warna, icon, is_default, deleted_at')
    .single();

  if (error || !data) return { ok: false, error: 'Gagal menambah kategori.' };
  return { ok: true, category: data as HarianCategory };
}

export async function updateHarianCategory(input: {
  id: string;
  nama: string;
  warna?: string;
  icon?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const nama = toTitleCase(input.nama);
  if (!nama) return { ok: false, error: 'Nama kategori wajib diisi.' };
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const updates: { nama: string; warna?: string; icon?: string } = { nama };
  if (input.warna) updates.warna = input.warna;
  if (input.icon) updates.icon = input.icon;

  const { error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', input.id)
    .eq('user_id', user.id)
    .eq('space', 'harian');

  return error ? { ok: false, error: 'Gagal mengubah kategori.' } : { ok: true };
}

export async function softDeleteHarianCategory(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { error } = await supabase
    .from('categories')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('space', 'harian');

  return error ? { ok: false, error: 'Gagal menghapus kategori.' } : { ok: true };
}

export async function createHarianTransaction(input: {
  wallet_id: string | null;
  to_wallet_id: string | null;
  jenis: TransactionKind;
  nominal: number;
  category_id: string | null;
  tanggal: string;
  catatan: string;
  metode?: string | null;
}): Promise<{ ok: boolean; transaction?: HarianTransaction; error?: string }> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Data transaksi tidak valid.' };
  }
  if (parsed.data.jenis === 'transfer') {
    if (!parsed.data.to_wallet_id || parsed.data.to_wallet_id === parsed.data.wallet_id) {
      return { ok: false, error: 'Dompet tujuan transfer harus berbeda dari dompet asal.' };
    }
  }
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: user.id,
      space: 'harian',
      wallet_id: parsed.data.wallet_id,
      to_wallet_id: parsed.data.jenis === 'transfer' ? parsed.data.to_wallet_id : null,
      jenis: parsed.data.jenis,
      nominal: parsed.data.nominal,
      category_id: parsed.data.jenis === 'transfer' ? null : parsed.data.category_id,
      tanggal: parsed.data.tanggal,
      catatan: parsed.data.catatan,
      metode: parsed.data.metode ?? null,
      sumber: 'manual',
      created_by: user.id,
    })
    .select('id, wallet_id, to_wallet_id, jenis, nominal, category_id, tanggal, catatan, metode, deleted_at')
    .single();

  if (error || !data) return { ok: false, error: 'Gagal menyimpan transaksi.' };
  return { ok: true, transaction: data as HarianTransaction };
}

export async function updateHarianTransaction(input: {
  id: string;
  jenis: TransactionKind;
  nominal: number;
  category_id: string | null;
  tanggal: string;
  catatan: string;
  metode?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = transactionSchema.safeParse({
    ...input,
    wallet_id: null,
    to_wallet_id: null,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Data transaksi tidak valid.' };
  }
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { error } = await supabase
    .from('transactions')
    .update({
      jenis: parsed.data.jenis,
      nominal: parsed.data.nominal,
      category_id: parsed.data.jenis === 'transfer' ? null : parsed.data.category_id,
      tanggal: parsed.data.tanggal,
      catatan: parsed.data.catatan,
      metode: parsed.data.metode ?? null,
    })
    .eq('id', input.id)
    .eq('user_id', user.id)
    .eq('space', 'harian');

  return error ? { ok: false, error: 'Gagal mengubah transaksi.' } : { ok: true };
}

export async function softDeleteHarianTransaction(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) return { ok: false, error: 'Mode pratinjau lokal.' };
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesi tidak ditemukan.' };

  const { error } = await supabase
    .from('transactions')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('space', 'harian');

  return error ? { ok: false, error: 'Gagal menghapus transaksi.' } : { ok: true };
}
