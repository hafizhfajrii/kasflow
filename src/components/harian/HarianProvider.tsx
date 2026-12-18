'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createHarianCategory,
  createHarianTransaction,
  createHarianWallet,
  softDeleteHarianCategory,
  softDeleteHarianTransaction,
  softDeleteHarianWallet,
  updateHarianCategory,
  updateHarianTransaction,
  type HarianDataset,
} from '@/app/(app)/harian/actions';
import {
  getTodayWib,
  toTitleCase,
  type CategoryKind,
  type HarianCategory,
  type HarianTransaction,
  type HarianWallet,
  type TransactionKind,
  type WalletKind,
} from '@/lib/harian/calculations';
import { createInitialPreviewState, DEFAULT_HARIAN_CATEGORIES } from '@/lib/harian/defaults';

const PREVIEW_STORAGE_KEY = 'kasflow-harian-preview-v1';

type HarianContextValue = {
  isPreview: boolean;
  wallets: HarianWallet[];
  categories: HarianCategory[];
  transactions: HarianTransaction[];
  addWallet: (input: { nama: string; jenis: WalletKind; saldo_awal: number }) => Promise<{ ok: boolean; error?: string }>;
  removeWallet: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addCategory: (input: { nama: string; jenis: CategoryKind; warna?: string; icon?: string }) => Promise<{ ok: boolean; error?: string }>;
  updateCategory: (id: string, updates: { nama: string; warna?: string; icon?: string }) => Promise<{ ok: boolean; error?: string }>;
  removeCategory: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addTransaction: (input: {
    wallet_id: string | null;
    to_wallet_id: string | null;
    jenis: TransactionKind;
    nominal: number;
    category_id: string | null;
    tanggal: string;
    catatan: string;
    metode?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateTransaction: (
    id: string,
    updates: {
      jenis: TransactionKind;
      nominal: number;
      category_id: string | null;
      tanggal: string;
      catatan: string;
      metode?: string | null;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  removeTransaction: (id: string) => Promise<{ ok: boolean; error?: string }>;
};

const HarianContext = createContext<HarianContextValue | null>(null);

export function HarianProvider({
  isPreview,
  initialData,
  children,
}: {
  isPreview: boolean;
  initialData: HarianDataset;
  children: ReactNode;
}) {
  const [wallets, setWallets] = useState<HarianWallet[]>(initialData.wallets);
  const [categories, setCategories] = useState<HarianCategory[]>(initialData.categories);
  const [transactions, setTransactions] = useState<HarianTransaction[]>(initialData.transactions);

  useEffect(() => {
    if (!isPreview) return;
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as HarianDataset;
          const defaultMap = new Map(
            DEFAULT_HARIAN_CATEGORIES.map((d) => [d.nama.toLowerCase(), d])
          );
          const hydratedCategories = (parsed.categories ?? []).map((c) => {
            if (c.warna && c.icon) return c;
            const match = defaultMap.get(c.nama.toLowerCase());
            return {
              ...c,
              warna: c.warna ?? match?.warna ?? '#0F766E',
              icon: c.icon ?? match?.icon ?? 'Tag',
            };
          });
          setWallets(parsed.wallets ?? []);
          setCategories(hydratedCategories);
          setTransactions(
            [...(parsed.transactions ?? [])].sort((a, b) => b.tanggal.localeCompare(a.tanggal))
          );
        } else {
          const seeded = createInitialPreviewState(getTodayWib());
          setWallets(seeded.wallets);
          setCategories(seeded.categories);
          setTransactions(seeded.transactions);
          localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(seeded));
        }
      } catch {
        const seeded = createInitialPreviewState(getTodayWib());
        setWallets(seeded.wallets);
        setCategories(seeded.categories);
        setTransactions(seeded.transactions);
      }
    });
  }, [isPreview]);

  function persistPreview(next: HarianDataset) {
    if (isPreview) {
      localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(next));
    }
  }

  async function addWallet(input: { nama: string; jenis: WalletKind; saldo_awal: number }) {
    if (!input.nama.trim()) return { ok: false, error: 'Nama dompet wajib diisi.' };
    if (input.saldo_awal < 0) return { ok: false, error: 'Saldo awal tidak boleh negatif.' };

    if (isPreview) {
      const wallet: HarianWallet = {
        id: `prev-w-${Date.now()}`,
        nama: input.nama.trim(),
        jenis: input.jenis,
        saldo_awal: Math.round(input.saldo_awal),
      };
      const next = [...wallets, wallet];
      setWallets(next);
      persistPreview({ wallets: next, categories, transactions });
      return { ok: true };
    }

    const res = await createHarianWallet(input);
    if (res.ok && res.wallet) {
      setWallets((prev) => [...prev, res.wallet!]);
    }
    return { ok: res.ok, error: res.error };
  }

  async function removeWallet(id: string) {
    if (isPreview) {
      const next = wallets.filter((w) => w.id !== id);
      setWallets(next);
      persistPreview({ wallets: next, categories, transactions });
      return { ok: true };
    }
    const res = await softDeleteHarianWallet(id);
    if (res.ok) setWallets((prev) => prev.filter((w) => w.id !== id));
    return res;
  }

  async function addCategory(input: { nama: string; jenis: CategoryKind; warna?: string; icon?: string }) {
    const cleanName = toTitleCase(input.nama);
    if (!cleanName) return { ok: false, error: 'Nama kategori wajib diisi.' };
    if (categories.some((c) => c.jenis === input.jenis && c.nama.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, error: 'Kategori sudah ada.' };
    }
    if (isPreview) {
      const category: HarianCategory = {
        id: `prev-c-${Date.now()}`,
        nama: cleanName,
        jenis: input.jenis,
        warna: input.warna ?? '#0F766E',
        icon: input.icon ?? 'Tag',
        is_default: false,
      };
      const next = [...categories, category];
      setCategories(next);
      persistPreview({ wallets, categories: next, transactions });
      return { ok: true };
    }
    const res = await createHarianCategory({ ...input, nama: cleanName });
    if (res.ok && res.category) {
      setCategories((prev) => [...prev, res.category!]);
    }
    return { ok: res.ok, error: res.error };
  }

  async function updateCategory(id: string, updates: { nama: string; warna?: string; icon?: string }) {
    const cleanName = toTitleCase(updates.nama);
    if (!cleanName) return { ok: false, error: 'Nama kategori wajib diisi.' };
    if (isPreview) {
      const next = categories.map((c) =>
        c.id === id
          ? {
              ...c,
              nama: cleanName,
              warna: updates.warna ?? c.warna,
              icon: updates.icon ?? c.icon,
            }
          : c
      );
      setCategories(next);
      persistPreview({ wallets, categories: next, transactions });
      return { ok: true };
    }
    const prevCategories = categories;
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              nama: cleanName,
              warna: updates.warna ?? c.warna,
              icon: updates.icon ?? c.icon,
            }
          : c
      )
    );
    const res = await updateHarianCategory({ id, nama: cleanName, warna: updates.warna, icon: updates.icon });
    if (!res.ok) {
      setCategories(prevCategories);
    }
    return res;
  }

  async function removeCategory(id: string) {
    if (isPreview) {
      const next = categories.filter((c) => c.id !== id);
      setCategories(next);
      persistPreview({ wallets, categories: next, transactions });
      return { ok: true };
    }
    const prevCategories = categories;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    const res = await softDeleteHarianCategory(id);
    if (!res.ok) setCategories(prevCategories);
    return res;
  }

  async function addTransaction(input: {
    wallet_id: string | null;
    to_wallet_id: string | null;
    jenis: TransactionKind;
    nominal: number;
    category_id: string | null;
    tanggal: string;
    catatan: string;
    metode?: string | null;
  }) {
    if (input.nominal <= 0) return { ok: false, error: 'Nominal harus lebih dari 0.' };
    if (input.jenis === 'transfer' && (!input.to_wallet_id || input.to_wallet_id === input.wallet_id)) {
      return { ok: false, error: 'Dompet tujuan transfer harus berbeda.' };
    }

    if (isPreview) {
      const tx: HarianTransaction = {
        id: `prev-t-${Date.now()}`,
        ...input,
        nominal: Math.round(input.nominal),
      };
      const next = [tx, ...transactions].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      setTransactions(next);
      persistPreview({ wallets, categories, transactions: next });
      return { ok: true };
    }

    const res = await createHarianTransaction(input);
    if (res.ok && res.transaction) {
      setTransactions((prev) =>
        [res.transaction!, ...prev].sort((a, b) => b.tanggal.localeCompare(a.tanggal))
      );
    }
    return { ok: res.ok, error: res.error };
  }

  async function updateTransaction(
    id: string,
    updates: {
      jenis: TransactionKind;
      nominal: number;
      category_id: string | null;
      tanggal: string;
      catatan: string;
      metode?: string | null;
    }
  ) {
    if (updates.nominal <= 0) return { ok: false, error: 'Nominal harus lebih dari 0.' };

    if (isPreview) {
      const next = transactions
        .map((t) =>
          t.id === id
            ? {
                ...t,
                jenis: updates.jenis,
                nominal: Math.round(updates.nominal),
                category_id: updates.category_id,
                tanggal: updates.tanggal,
                catatan: updates.catatan,
                metode: updates.metode ?? null,
              }
            : t
        )
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
      setTransactions(next);
      persistPreview({ wallets, categories, transactions: next });
      return { ok: true };
    }

    const prevTransactions = transactions;
    setTransactions((prev) =>
      prev
        .map((t) =>
          t.id === id
            ? {
                ...t,
                jenis: updates.jenis,
                nominal: Math.round(updates.nominal),
                category_id: updates.category_id,
                tanggal: updates.tanggal,
                catatan: updates.catatan,
                metode: updates.metode ?? null,
              }
            : t
        )
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    );
    const res = await updateHarianTransaction({ id, ...updates });
    if (!res.ok) {
      setTransactions(prevTransactions);
    }
    return res;
  }

  async function removeTransaction(id: string) {
    if (isPreview) {
      const next = transactions.filter((t) => t.id !== id);
      setTransactions(next);
      persistPreview({ wallets, categories, transactions: next });
      return { ok: true };
    }
    const prevTransactions = transactions;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    const res = await softDeleteHarianTransaction(id);
    if (!res.ok) setTransactions(prevTransactions);
    return res;
  }

  return (
    <HarianContext.Provider
      value={{
        isPreview,
        wallets,
        categories,
        transactions,
        addWallet,
        removeWallet,
        addCategory,
        updateCategory,
        removeCategory,
        addTransaction,
        updateTransaction,
        removeTransaction,
      }}
    >
      {children}
    </HarianContext.Provider>
  );
}

export function useHarian() {
  const ctx = useContext(HarianContext);
  if (!ctx) {
    throw new Error('useHarian harus dipanggil di dalam HarianProvider.');
  }
  return ctx;
}

export function useHarianOptional() {
  return useContext(HarianContext);
}
