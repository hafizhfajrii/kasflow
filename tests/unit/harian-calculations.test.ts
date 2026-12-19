import { describe, it, expect } from 'vitest';
import {
  calculateWalletBalance,
  calculateTotalBalance,
  wouldCauseNegativeBalance,
  calculatePeriodSummary,
  buildIncomeExpenseSeries,
  buildDailyExpenseWithAverage,
  buildExpenseByCategory,
  buildBalanceTrendSeries,
  buildCategoryBreakdown,
  formatAxisNumber,
  formatRupiah,
  getBucketGranularity,
  getPeriodRange,
  toTitleCase,
  type HarianWallet,
  type HarianCategory,
  type HarianTransaction,
} from '@/lib/harian/calculations';

const wallets: HarianWallet[] = [
  { id: 'w1', nama: 'Tunai', jenis: 'tunai', saldo_awal: 500_000 },
  { id: 'w2', nama: 'BCA', jenis: 'bank', saldo_awal: 1_000_000 },
];

const categories: HarianCategory[] = [
  { id: 'c1', nama: 'Gaji', jenis: 'masuk', warna: '#16A34A', icon: 'Briefcase' },
  { id: 'c2', nama: 'Makan', jenis: 'keluar', warna: '#F97316', icon: 'Utensils' },
  { id: 'c3', nama: 'Transport', jenis: 'keluar', warna: '#0EA5E9', icon: 'Car' },
  { id: 'c4', nama: 'Listrik', jenis: 'keluar' },
  { id: 'c5', nama: 'Internet', jenis: 'keluar' },
  { id: 'c6', nama: 'Hiburan', jenis: 'keluar' },
  { id: 'c7', nama: 'Kesehatan', jenis: 'keluar' },
  { id: 'c8', nama: 'Donasi', jenis: 'keluar' },
];

const txs: HarianTransaction[] = [
  {
    id: 't1',
    wallet_id: 'w2',
    to_wallet_id: null,
    jenis: 'masuk',
    nominal: 2_000_000,
    category_id: 'c1',
    tanggal: '2026-12-01',
    catatan: 'Gaji',
  },
  {
    id: 't2',
    wallet_id: 'w2',
    to_wallet_id: 'w1',
    jenis: 'transfer',
    nominal: 300_000,
    category_id: null,
    tanggal: '2026-12-02',
    catatan: 'Tarik tunai',
  },
  {
    id: 't3',
    wallet_id: 'w1',
    to_wallet_id: null,
    jenis: 'keluar',
    nominal: 50_000,
    category_id: 'c2',
    tanggal: '2026-12-03',
    catatan: 'Makan siang',
  },
  {
    id: 't4',
    wallet_id: 'w1',
    to_wallet_id: null,
    jenis: 'keluar',
    nominal: 999_000,
    category_id: 'c2',
    tanggal: '2026-12-03',
    catatan: 'Dihapus',
    deleted_at: '2026-12-04T00:00:00Z',
  },
];

describe('Harian pure calculations', () => {
  it('calculates wallet balances including transfers and ignoring soft-deleted rows', () => {
    expect(calculateWalletBalance(wallets[0], txs)).toBe(750_000); // 500k + 300k - 50k
    expect(calculateWalletBalance(wallets[1], txs)).toBe(2_700_000); // 1000k + 2000k - 300k
    expect(calculateTotalBalance(wallets, txs)).toBe(3_450_000);
  });

  it('detects negative balance risk on expense', () => {
    expect(wouldCauseNegativeBalance(100_000, 150_000)).toBe(true);
    expect(wouldCauseNegativeBalance(100_000, 100_000)).toBe(false);
  });

  it('excludes transfers from period income/expense totals', () => {
    const summary = calculatePeriodSummary(txs, '2026-12-01', '2026-12-31');
    expect(summary.totalMasuk).toBe(2_000_000);
    expect(summary.totalKeluar).toBe(50_000);
  });

  it('determines bucket granularity per PRD (<=14d daily, <=90d weekly, >90d monthly)', () => {
    expect(getBucketGranularity('2026-12-01', '2026-12-14')).toBe('day');
    expect(getBucketGranularity('2026-10-01', '2026-12-15')).toBe('week');
    expect(getBucketGranularity('2026-01-01', '2026-12-15')).toBe('month');
  });

  it('returns all expense categories sorted descending with percentages and custom colors', () => {
    const manyExpenses: HarianTransaction[] = [
      { id: 'e1', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 700_000, category_id: 'c2', tanggal: '2026-12-05', catatan: '' },
      { id: 'e2', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 600_000, category_id: 'c3', tanggal: '2026-12-05', catatan: '' },
      { id: 'e3', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 500_000, category_id: 'c4', tanggal: '2026-12-05', catatan: '' },
      { id: 'e4', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 400_000, category_id: 'c5', tanggal: '2026-12-05', catatan: '' },
      { id: 'e5', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 300_000, category_id: 'c6', tanggal: '2026-12-05', catatan: '' },
      { id: 'e6', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 200_000, category_id: 'c7', tanggal: '2026-12-05', catatan: '' },
      { id: 'e7', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 100_000, category_id: 'c8', tanggal: '2026-12-05', catatan: '' },
    ];
    const slices = buildExpenseByCategory(manyExpenses, categories, '2026-12-01', '2026-12-31');
    expect(slices.length).toBe(7);
    expect(slices[0].name).toBe('Makan');
    expect(slices[0].color).toBe('#F97316');
    expect(slices[0].percent).toBe(25); // 700k / 2800k = 25%
    expect(slices[1].color).toBe('#0EA5E9');
    expect(slices[6].name).toBe('Donasi');
    expect(slices[6].value).toBe(100_000);
  });

  it('builds income/expense series with Indonesian short month labels (e.g. 01 Des) and balance trend', () => {
    const ie = buildIncomeExpenseSeries(txs, '2026-12-01', '2026-12-07');
    expect(ie[0].label).toBe('01 Des');
    expect(ie.some((p) => p.masuk === 2_000_000)).toBe(true);
    expect(ie.some((p) => p.keluar === 50_000)).toBe(true);

    const trend = buildBalanceTrendSeries(wallets, txs, '2026-12-01', '2026-12-03');
    expect(trend[trend.length - 1].saldo).toBe(3_450_000);
  });

  it('converts category names to Title Case', () => {
    expect(toTitleCase('makan dan minum')).toBe('Makan Dan Minum');
    expect(toTitleCase('  transportasi umum  ')).toBe('Transportasi Umum');
  });

  it('formats rupiah in Indonesian locale', () => {
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000');
  });

  it('formats compact axis numbers in Indonesian (rb/jt) and English (K/M)', () => {
    expect(formatAxisNumber(0, 'id')).toBe('0');
    expect(formatAxisNumber(500_000, 'id')).toBe('500rb');
    expect(formatAxisNumber(1_500_000, 'id')).toBe('1,5jt');
    expect(formatAxisNumber(-6_000_000, 'id')).toBe('-6jt');
    expect(formatAxisNumber(500_000, 'en')).toBe('500K');
    expect(formatAxisNumber(1_500_000, 'en')).toBe('1.5M');
    expect(formatAxisNumber(-6_000_000, 'en')).toBe('-6M');
  });

  it('builds category breakdown with totals, frequency, percentages sorted descending', () => {
    const sample: HarianTransaction[] = [
      { id: 'b1', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 50_000, category_id: 'c2', tanggal: '2026-12-02', catatan: '' },
      { id: 'b2', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 150_000, category_id: 'c2', tanggal: '2026-12-03', catatan: '' },
      { id: 'b3', wallet_id: 'w1', to_wallet_id: null, jenis: 'keluar', nominal: 300_000, category_id: 'c3', tanggal: '2026-12-04', catatan: '' },
      { id: 'b4', wallet_id: 'w1', to_wallet_id: null, jenis: 'masuk', nominal: 1_000_000, category_id: 'c1', tanggal: '2026-12-01', catatan: '' },
    ];
    const keluar = buildCategoryBreakdown(sample, categories, '2026-12-01', '2026-12-31', 'keluar');
    expect(keluar).toHaveLength(2);
    expect(keluar[0]).toMatchObject({ name: 'Transport', value: 300_000, count: 1, percent: 60 });
    expect(keluar[1]).toMatchObject({ name: 'Makan', value: 200_000, count: 2, percent: 40 });

    const masuk = buildCategoryBreakdown(sample, categories, '2026-12-01', '2026-12-31', 'masuk');
    expect(masuk).toHaveLength(1);
    expect(masuk[0]).toMatchObject({ name: 'Gaji', value: 1_000_000, count: 1, percent: 100 });
  });

  it('builds daily expense series and average over elapsed days', () => {
    const res = buildDailyExpenseWithAverage(txs, '2026-12-01', '2026-12-10', '2026-12-05');
    expect(res.points).toHaveLength(10);
    expect(res.dayCount).toBe(5);
    expect(res.average).toBe(10_000); // 50_000 / 5 days
    expect(res.points.find((p) => p.key === '2026-12-03')?.keluar).toBe(50_000);
  });

  it('computes 7d, 30d, and last_month period ranges accurately', () => {
    expect(getPeriodRange('7d', '2026-12-17')).toEqual({
      start: '2026-12-11',
      end: '2026-12-17',
      prevStart: '2026-12-04',
      prevEnd: '2026-12-10',
    });
    expect(getPeriodRange('last_month', '2026-12-17')).toEqual({
      start: '2026-11-01',
      end: '2026-11-30',
      prevStart: '2026-10-01',
      prevEnd: '2026-10-31',
    });
  });
});
