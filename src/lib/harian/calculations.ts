export type WalletKind = 'tunai' | 'bank' | 'ewallet';
export type CategoryKind = 'masuk' | 'keluar';
export type TransactionKind = 'masuk' | 'keluar' | 'transfer';

export type HarianWallet = {
  id: string;
  nama: string;
  jenis: WalletKind;
  saldo_awal: number;
  deleted_at?: string | null;
};

export type HarianCategory = {
  id: string;
  nama: string;
  jenis: CategoryKind;
  warna?: string;
  icon?: string;
  is_default?: boolean;
  deleted_at?: string | null;
};

export const SHORT_MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

export const FULL_MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
] as const;

export function toTitleCase(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatShortDateId(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  const monthLabel = SHORT_MONTHS_ID[(m - 1) % 12] ?? String(m);
  return `${String(d).padStart(2, '0')} ${monthLabel}`;
}

export function formatFullDateId(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const monthLabel = SHORT_MONTHS_ID[(m - 1) % 12] ?? String(m);
  return `${String(d).padStart(2, '0')} ${monthLabel} ${y}`;
}

export function formatMonthYearId(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  const monthLabel = FULL_MONTHS_ID[(m - 1) % 12] ?? String(m);
  return `${monthLabel} ${y}`;
}

export type HarianTransaction = {
  id: string;
  wallet_id: string | null;
  to_wallet_id: string | null;
  jenis: TransactionKind;
  nominal: number;
  category_id: string | null;
  tanggal: string; // YYYY-MM-DD (WIB)
  catatan: string;
  metode?: string | null;
  deleted_at?: string | null;
};

export type BucketGranularity = 'day' | 'week' | 'month';

export const DONUT_COLORS = [
  '#0F766E',
  '#0EA5E9',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#94A3B8',
] as const;

function isActive(row: { deleted_at?: string | null }): boolean {
  return row.deleted_at == null;
}

export function formatRupiah(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatAxisNumber(amount: number, locale: 'id' | 'en' = 'id'): string {
  const abs = Math.abs(Math.round(amount));
  if (abs === 0) return '0';
  const sign = amount < 0 ? '-' : '';
  const sep = locale === 'en' ? '.' : ',';

  const formatCompact = (val: number, suffix: string) => {
    const rounded = Number(val.toFixed(1));
    const str = Number.isInteger(rounded)
      ? String(rounded)
      : rounded.toFixed(1).replace('.', sep);
    return `${sign}${str}${suffix}`;
  };

  if (abs >= 1_000_000_000) {
    return formatCompact(abs / 1_000_000_000, locale === 'en' ? 'B' : 'M');
  }
  if (abs >= 1_000_000) {
    return formatCompact(abs / 1_000_000, locale === 'en' ? 'M' : 'jt');
  }
  if (abs >= 1_000) {
    return formatCompact(abs / 1_000, locale === 'en' ? 'K' : 'rb');
  }
  return `${sign}${abs}`;
}

export function calculateWalletBalance(
  wallet: HarianWallet,
  transactions: HarianTransaction[]
): number {
  let balance = wallet.saldo_awal;
  for (const tx of transactions) {
    if (!isActive(tx)) continue;
    if (tx.jenis === 'masuk' && tx.wallet_id === wallet.id) {
      balance += tx.nominal;
    } else if (tx.jenis === 'keluar' && tx.wallet_id === wallet.id) {
      balance -= tx.nominal;
    } else if (tx.jenis === 'transfer') {
      if (tx.wallet_id === wallet.id) balance -= tx.nominal;
      if (tx.to_wallet_id === wallet.id) balance += tx.nominal;
    }
  }
  return balance;
}

export function calculateTotalBalance(
  wallets: HarianWallet[],
  transactions: HarianTransaction[]
): number {
  const activeWallets = wallets.filter(isActive);
  if (activeWallets.length === 0) {
    let balance = 0;
    for (const tx of transactions) {
      if (!isActive(tx)) continue;
      if (tx.jenis === 'masuk') balance += tx.nominal;
      else if (tx.jenis === 'keluar') balance -= tx.nominal;
    }
    return balance;
  }
  return activeWallets.reduce((sum, w) => sum + calculateWalletBalance(w, transactions), 0);
}

export function wouldCauseNegativeBalance(currentBalance: number, nominal: number): boolean {
  return currentBalance - nominal < 0;
}

export function calculatePeriodSummary(
  transactions: HarianTransaction[],
  startDate: string,
  endDate: string
): { totalMasuk: number; totalKeluar: number; net: number } {
  let totalMasuk = 0;
  let totalKeluar = 0;

  for (const tx of transactions) {
    if (!isActive(tx)) continue;
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    if (tx.jenis === 'masuk') totalMasuk += tx.nominal;
    else if (tx.jenis === 'keluar') totalKeluar += tx.nominal;
    // 'transfer' is excluded from income/expense totals per PRD
  }

  return { totalMasuk, totalKeluar, net: totalMasuk - totalKeluar };
}

function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayWib(): string {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function getPeriodRange(
  preset: 'today' | 'week' | '7d' | '30d' | 'month' | 'last_month' | 'year',
  refDate: string = getTodayWib()
): { start: string; end: string; prevStart: string; prevEnd: string } {
  const d = parseIsoDate(refDate);

  if (preset === 'today') {
    const prev = new Date(d);
    prev.setUTCDate(prev.getUTCDate() - 1);
    const p = toIsoDate(prev);
    return { start: refDate, end: refDate, prevStart: p, prevEnd: p };
  }

  if (preset === '7d' || preset === '30d') {
    const days = preset === '7d' ? 7 : 30;
    const startD = new Date(d);
    startD.setUTCDate(d.getUTCDate() - (days - 1));
    const prevEndD = new Date(startD);
    prevEndD.setUTCDate(startD.getUTCDate() - 1);
    const prevStartD = new Date(prevEndD);
    prevStartD.setUTCDate(prevEndD.getUTCDate() - (days - 1));
    return {
      start: toIsoDate(startD),
      end: refDate,
      prevStart: toIsoDate(prevStartD),
      prevEnd: toIsoDate(prevEndD),
    };
  }

  if (preset === 'week') {
    const day = d.getUTCDay(); // 0=Sun..6=Sat
    const diffToMon = day === 0 ? -6 : 1 - day;
    const startD = new Date(d);
    startD.setUTCDate(d.getUTCDate() + diffToMon);
    const endD = new Date(startD);
    endD.setUTCDate(startD.getUTCDate() + 6);
    const prevStartD = new Date(startD);
    prevStartD.setUTCDate(startD.getUTCDate() - 7);
    const prevEndD = new Date(startD);
    prevEndD.setUTCDate(startD.getUTCDate() - 1);
    return {
      start: toIsoDate(startD),
      end: toIsoDate(endD),
      prevStart: toIsoDate(prevStartD),
      prevEnd: toIsoDate(prevEndD),
    };
  }

  if (preset === 'month') {
    const startD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
    const endD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    const prevStartD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
    const prevEndD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0));
    return {
      start: toIsoDate(startD),
      end: toIsoDate(endD),
      prevStart: toIsoDate(prevStartD),
      prevEnd: toIsoDate(prevEndD),
    };
  }

  if (preset === 'last_month') {
    const startD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1));
    const endD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0));
    const prevStartD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2, 1));
    const prevEndD = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 0));
    return {
      start: toIsoDate(startD),
      end: toIsoDate(endD),
      prevStart: toIsoDate(prevStartD),
      prevEnd: toIsoDate(prevEndD),
    };
  }

  // year
  const y = d.getUTCFullYear();
  return {
    start: `${y}-01-01`,
    end: `${y}-12-31`,
    prevStart: `${y - 1}-01-01`,
    prevEnd: `${y - 1}-12-31`,
  };
}

export function getBucketGranularity(startDate: string, endDate: string): BucketGranularity {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  const diffDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
  if (diffDays <= 14) return 'day';
  if (diffDays <= 90) return 'week';
  return 'month';
}

function getBucketKey(dateStr: string, granularity: BucketGranularity): string {
  if (granularity === 'day') return dateStr;
  if (granularity === 'month') return dateStr.slice(0, 7);

  // week starting Monday
  const d = parseIsoDate(dateStr);
  const day = d.getUTCDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMon);
  return toIsoDate(d);
}

function formatBucketLabel(key: string, granularity: BucketGranularity): string {
  if (granularity === 'month') {
    const [y, m] = key.split('-').map(Number);
    const monthLabel = SHORT_MONTHS_ID[(m - 1) % 12] ?? String(m);
    return `${monthLabel} ${String(y).slice(2)}`;
  }
  return formatShortDateId(key);
}

function enumerateBuckets(
  startDate: string,
  endDate: string,
  granularity: BucketGranularity
): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const cur = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);

  while (cur <= end) {
    const key = getBucketKey(toIsoDate(cur), granularity);
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return keys;
}

export type IncomeExpensePoint = {
  key: string;
  label: string;
  masuk: number;
  keluar: number;
};

export function buildIncomeExpenseSeries(
  transactions: HarianTransaction[],
  startDate: string,
  endDate: string,
  granularityOverride?: BucketGranularity
): IncomeExpensePoint[] {
  const granularity = granularityOverride ?? getBucketGranularity(startDate, endDate);
  const keys = enumerateBuckets(startDate, endDate, granularity);
  const map = new Map<string, { masuk: number; keluar: number }>();
  for (const k of keys) map.set(k, { masuk: 0, keluar: 0 });

  for (const tx of transactions) {
    if (!isActive(tx)) continue;
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    if (tx.jenis === 'transfer') continue;
    const k = getBucketKey(tx.tanggal, granularity);
    const entry = map.get(k);
    if (!entry) continue;
    if (tx.jenis === 'masuk') entry.masuk += tx.nominal;
    if (tx.jenis === 'keluar') entry.keluar += tx.nominal;
  }

  return keys.map((k) => ({
    key: k,
    label: formatBucketLabel(k, granularity),
    masuk: map.get(k)?.masuk ?? 0,
    keluar: map.get(k)?.keluar ?? 0,
  }));
}

export type DailyExpenseAverageResult = {
  points: Array<{ key: string; label: string; keluar: number }>;
  average: number;
  dayCount: number;
};

export function buildDailyExpenseWithAverage(
  transactions: HarianTransaction[],
  startDate: string,
  endDate: string,
  todayStr: string = getTodayWib()
): DailyExpenseAverageResult {
  const keys = enumerateBuckets(startDate, endDate, 'day');
  const totals = new Map<string, number>();
  for (const k of keys) totals.set(k, 0);

  let totalKeluar = 0;
  for (const tx of transactions) {
    if (!isActive(tx) || tx.jenis !== 'keluar') continue;
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    totals.set(tx.tanggal, (totals.get(tx.tanggal) ?? 0) + tx.nominal);
    totalKeluar += tx.nominal;
  }

  const effectiveEnd = endDate > todayStr && startDate <= todayStr ? todayStr : endDate;
  const dayCount = Math.max(
    1,
    Math.floor((parseIsoDate(effectiveEnd).getTime() - parseIsoDate(startDate).getTime()) / 86_400_000) + 1
  );

  return {
    points: keys.map((k) => ({
      key: k,
      label: formatBucketLabel(k, 'day'),
      keluar: totals.get(k) ?? 0,
    })),
    average: Math.round(totalKeluar / dayCount),
    dayCount,
  };
}

export type CategorySlice = {
  name: string;
  value: number;
  percent: number;
  color: string;
};

export function buildExpenseByCategory(
  transactions: HarianTransaction[],
  categories: HarianCategory[],
  startDate: string,
  endDate: string
): CategorySlice[] {
  const catNames = new Map(categories.map((c) => [c.id, c.nama]));
  const catColors = new Map(categories.map((c) => [c.nama, c.warna]));
  const totals = new Map<string, number>();

  for (const tx of transactions) {
    if (!isActive(tx) || tx.jenis !== 'keluar') continue;
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    const name = (tx.category_id && catNames.get(tx.category_id)) || 'Tanpa Kategori';
    totals.set(name, (totals.get(name) ?? 0) + tx.nominal);
  }

  const grandTotal = Array.from(totals.values()).reduce((sum, v) => sum + v, 0);

  const sorted = Array.from(totals.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  return sorted.map((item, i) => ({
    name: item.name,
    value: item.value,
    percent: grandTotal > 0 ? Number(((item.value / grandTotal) * 100).toFixed(1)) : 0,
    color: catColors.get(item.name) || DONUT_COLORS[i % DONUT_COLORS.length],
  }));
}

export type CategoryBreakdownItem = {
  id: string;
  name: string;
  value: number;
  count: number;
  percent: number;
  color: string;
  icon?: string;
};

export function buildCategoryBreakdown(
  transactions: HarianTransaction[],
  categories: HarianCategory[],
  startDate: string,
  endDate: string,
  kind: CategoryKind
): CategoryBreakdownItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { id: string; name: string; value: number; count: number; color?: string; icon?: string }>();

  for (const tx of transactions) {
    if (!isActive(tx) || tx.jenis !== kind) continue;
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    const cat = tx.category_id ? catMap.get(tx.category_id) : undefined;
    const key = cat?.id ?? '__uncategorized__';
    const existing = totals.get(key);
    if (existing) {
      existing.value += tx.nominal;
      existing.count += 1;
    } else {
      totals.set(key, {
        id: key,
        name: cat?.nama ?? 'Tanpa Kategori',
        value: tx.nominal,
        count: 1,
        color: cat?.warna,
        icon: cat?.icon,
      });
    }
  }

  const grandTotal = Array.from(totals.values()).reduce((sum, v) => sum + v.value, 0);

  return Array.from(totals.values())
    .sort((a, b) => b.value - a.value)
    .map((item, i) => ({
      id: item.id,
      name: item.name,
      value: item.value,
      count: item.count,
      percent: grandTotal > 0 ? Number(((item.value / grandTotal) * 100).toFixed(1)) : 0,
      color: item.color || DONUT_COLORS[i % DONUT_COLORS.length],
      icon: item.icon,
    }));
}

export type BalanceTrendPoint = {
  key: string;
  label: string;
  saldo: number;
};

export function buildBalanceTrendSeries(
  wallets: HarianWallet[],
  transactions: HarianTransaction[],
  startDate: string,
  endDate: string,
  granularityOverride?: BucketGranularity
): BalanceTrendPoint[] {
  const granularity = granularityOverride ?? getBucketGranularity(startDate, endDate);
  const keys = enumerateBuckets(startDate, endDate, granularity);

  const initialTotal = wallets
    .filter(isActive)
    .reduce((sum, w) => sum + w.saldo_awal, 0);

  let running = initialTotal;
  const activeTxs = transactions.filter(isActive);

  // Include transactions before startDate in starting balance
  for (const tx of activeTxs) {
    if (tx.tanggal < startDate) {
      if (tx.jenis === 'masuk') running += tx.nominal;
      else if (tx.jenis === 'keluar') running -= tx.nominal;
    }
  }

  const netPerBucket = new Map<string, number>();
  for (const tx of activeTxs) {
    if (tx.tanggal < startDate || tx.tanggal > endDate) continue;
    if (tx.jenis === 'transfer') continue;
    const k = getBucketKey(tx.tanggal, granularity);
    const delta = tx.jenis === 'masuk' ? tx.nominal : -tx.nominal;
    netPerBucket.set(k, (netPerBucket.get(k) ?? 0) + delta);
  }

  return keys.map((k) => {
    running += netPerBucket.get(k) ?? 0;
    return {
      key: k,
      label: formatBucketLabel(k, granularity),
      saldo: running,
    };
  });
}
