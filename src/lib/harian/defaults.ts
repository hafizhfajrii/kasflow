import type { HarianCategory, HarianTransaction, HarianWallet } from './calculations';

export const DEFAULT_HARIAN_CATEGORIES: Array<Omit<HarianCategory, 'id'>> = [
  { nama: 'Gaji', jenis: 'masuk', warna: '#16A34A', icon: 'Briefcase', is_default: true },
  { nama: 'Bonus & Hadiah', jenis: 'masuk', warna: '#14B8A6', icon: 'Gift', is_default: true },
  { nama: 'Pemasukan Lain', jenis: 'masuk', warna: '#0EA5E9', icon: 'Wallet', is_default: true },
  { nama: 'Makan & Minum', jenis: 'keluar', warna: '#F97316', icon: 'Utensils', is_default: true },
  { nama: 'Transportasi', jenis: 'keluar', warna: '#0EA5E9', icon: 'Car', is_default: true },
  { nama: 'Tagihan & Utilitas', jenis: 'keluar', warna: '#F59E0B', icon: 'Zap', is_default: true },
  { nama: 'Belanja', jenis: 'keluar', warna: '#8B5CF6', icon: 'ShoppingBag', is_default: true },
  { nama: 'Kesehatan', jenis: 'keluar', warna: '#E11D48', icon: 'HeartPulse', is_default: true },
  { nama: 'Hiburan', jenis: 'keluar', warna: '#EC4899', icon: 'Gamepad2', is_default: true },
  { nama: 'Pengeluaran Lain', jenis: 'keluar', warna: '#64748B', icon: 'Tag', is_default: true },
];

export function createInitialPreviewState(today: string): {
  wallets: HarianWallet[];
  categories: HarianCategory[];
  transactions: HarianTransaction[];
} {
  const categories: HarianCategory[] = DEFAULT_HARIAN_CATEGORIES.map((c, idx) => ({
    id: `prev-c${idx + 1}`,
    ...c,
  }));

  const transactions: HarianTransaction[] = [
    {
      id: 'prev-t1',
      wallet_id: null,
      to_wallet_id: null,
      jenis: 'masuk',
      nominal: 4_500_000,
      category_id: 'prev-c1',
      tanggal: today,
      catatan: 'Gaji bulanan',
    },
    {
      id: 'prev-t2',
      wallet_id: null,
      to_wallet_id: null,
      jenis: 'keluar',
      nominal: 45_000,
      category_id: 'prev-c4',
      tanggal: today,
      catatan: 'Makan siang',
    },
  ];

  return { wallets: [], categories, transactions };
}
