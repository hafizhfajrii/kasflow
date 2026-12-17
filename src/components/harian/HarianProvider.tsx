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
  type HarianDataset,
} from '@/app/(app)/harian/actions';
import {
  getTodayWib,
  type CategoryKind,
  type HarianCategory,
  type HarianTransaction,
  type HarianWallet,
  type TransactionKind,
  type WalletKind,
} from '@/lib/harian/calculations';
import { createInitialPreviewState } from '@/lib/harian/defaults';

const PREVIEW_STORAGE_KEY = 'kasflow-harian-preview-v1';

type HarianContextValue = {
  isPreview: boolean;
  wallets: HarianWallet[];
  categories: HarianCategory[];
  transactions: HarianTransaction[];
  addWallet: (input: { nama: string; jenis: WalletKind; saldo_awal: number }) => Promise<{ ok: boolean; error?: string }>;
  removeWallet: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addCategory: (input: { nama: string; jenis: CategoryKind }) => Promise<{ ok: boolean; error?: string }>;
  renameCategory: (id: string, nama: string) => Promise<{ ok: boolean; error?: string }>;
  removeCategory: (id: string) => Promise<{ ok: boolean; error?: string }>;
  addTransaction: (input: {
    wallet_id: string | null;
    to_wallet_id: string | null;
    jenis: TransactionKind;
    nominal: number;
    category_id: string | null;
    tanggal: string;
    catatan: string;
  }) => Promise<{ ok: boolean; error?: string }>;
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
          setWallets(parsed.wallets ?? []);
          setCategories(parsed.categories ?? []);
          setTransactions(parsed.transactions ?? []);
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

  async function addCategory(input: { nama: string; jenis: CategoryKind }) {
    if (!input.nama.trim()) return { ok: false, error: 'Nama kategori wajib diisi.' };
    if (isPreview) {
      const category: HarianCategory = {
        id: `prev-c-${Date.now()}`,
        nama: input.nama.trim(),
        jenis: input.jenis,
        is_default: false,
      };
      const next = [...categories, category];
      setCategories(next);
      persistPreview({ wallets, categories: next, transactions });
      return { ok: true };
    }
    const res = await createHarianCategory(input);
    if (res.ok && res.category) {
      setCategories((prev) => [...prev, res.category!]);
    }
    return { ok: res.ok, error: res.error };
  }

  async function renameCategory(id: string, nama: string) {
    if (!nama.trim()) return { ok: false, error: 'Nama kategori wajib diisi.' };
    if (isPreview) {
      const next = categories.map((c) => (c.id === id ? { ...c, nama: nama.trim() } : c));
      setCategories(next);
      persistPreview({ wallets, categories: next, transactions });
      return { ok: true };
    }
    const res = await updateHarianCategory({ id, nama });
    if (res.ok) {
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, nama: nama.trim() } : c)));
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
    const res = await softDeleteHarianCategory(id);
    if (res.ok) setCategories((prev) => prev.filter((c) => c.id !== id));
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
      const next = [tx, ...transactions];
      setTransactions(next);
      persistPreview({ wallets, categories, transactions: next });
      return { ok: true };
    }

    const res = await createHarianTransaction(input);
    if (res.ok && res.transaction) {
      setTransactions((prev) => [res.transaction!, ...prev]);
    }
    return { ok: res.ok, error: res.error };
  }

  async function removeTransaction(id: string) {
    if (isPreview) {
      const next = transactions.filter((t) => t.id !== id);
      setTransactions(next);
      persistPreview({ wallets, categories, transactions: next });
      return { ok: true };
    }
    const res = await softDeleteHarianTransaction(id);
    if (res.ok) setTransactions((prev) => prev.filter((t) => t.id !== id));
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
        renameCategory,
        removeCategory,
        addTransaction,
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
