import type { HarianCategory, HarianTransaction, HarianWallet } from './calculations';

export const DEFAULT_HARIAN_CATEGORIES: Array<Omit<HarianCategory, 'id'>> = [
  { nama: 'Gaji', jenis: 'masuk', is_default: true },
  { nama: 'Bonus & Hadiah', jenis: 'masuk', is_default: true },
  { nama: 'Pemasukan Lain', jenis: 'masuk', is_default: true },
  { nama: 'Makan & Minum', jenis: 'keluar', is_default: true },
  { nama: 'Transportasi', jenis: 'keluar', is_default: true },
  { nama: 'Tagihan & Utilitas', jenis: 'keluar', is_default: true },
  { nama: 'Belanja', jenis: 'keluar', is_default: true },
  { nama: 'Kesehatan', jenis: 'keluar', is_default: true },
  { nama: 'Hiburan', jenis: 'keluar', is_default: true },
  { nama: 'Pengeluaran Lain', jenis: 'keluar', is_default: true },
];

export function createInitialPreviewState(today: string): {
  wallets: HarianWallet[];
  categories: HarianCategory[];
  transactions: HarianTransaction[];
} {
  const wallets: HarianWallet[] = [
    { id: 'prev-w1', nama: 'Dompet Tunai', jenis: 'tunai', saldo_awal: 500_000 },
    { id: 'prev-w2', nama: 'Rekening Bank', jenis: 'bank', saldo_awal: 2_500_000 },
  ];

  const categories: HarianCategory[] = DEFAULT_HARIAN_CATEGORIES.map((c, idx) => ({
    id: `prev-c${idx + 1}`,
    ...c,
  }));

  const transactions: HarianTransaction[] = [
    {
      id: 'prev-t1',
      wallet_id: 'prev-w2',
      to_wallet_id: null,
      jenis: 'masuk',
      nominal: 4_500_000,
      category_id: 'prev-c1',
      tanggal: today,
      catatan: 'Gaji bulanan',
    },
    {
      id: 'prev-t2',
      wallet_id: 'prev-w1',
      to_wallet_id: null,
      jenis: 'keluar',
      nominal: 45_000,
      category_id: 'prev-c4',
      tanggal: today,
      catatan: 'Makan siang',
    },
  ];

  return { wallets, categories, transactions };
}
