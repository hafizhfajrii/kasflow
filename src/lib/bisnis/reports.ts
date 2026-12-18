import type { SensitiveSettings } from './permissions';
import type { BusinessExpense, BusinessSale } from '@/components/bisnis/BisnisProvider';
import type { StockMovement } from '@/lib/finance/types';
import { formatShortDateId, getBucketGranularity, SHORT_MONTHS_ID, type BucketGranularity } from '@/lib/harian/calculations';

export function calculateProfitAndLoss(input: {
  penjualan: number;
  hpp: number;
  biayaOperasional: number;
}): { labaKotor: number; labaBersih: number; marginBersihPersen: number } {
  const labaKotor = Math.round(input.penjualan - input.hpp);
  const labaBersih = Math.round(labaKotor - input.biayaOperasional);
  const marginBersihPersen =
    input.penjualan > 0 ? Number(((labaBersih / input.penjualan) * 100).toFixed(2)) : 0;
  return { labaKotor, labaBersih, marginBersihPersen };
}

export function calculateCashFlow(input: {
  saldoAwal: number;
  penjualanLunas: number;
  biayaOperasional: number;
  pembelianStokAtauBahan: number;
}): { kasMasuk: number; kasKeluar: number; kasBersih: number; saldoAkhir: number } {
  const kasMasuk = Math.round(input.penjualanLunas);
  const kasKeluar = Math.round(input.biayaOperasional + input.pembelianStokAtauBahan);
  const kasBersih = Math.round(kasMasuk - kasKeluar);
  return {
    kasMasuk,
    kasKeluar,
    kasBersih,
    saldoAkhir: Math.round(input.saldoAwal + kasBersih),
  };
}

export type SafeBisnisReport = {
  omzet: number | null;
  hpp: number | null;
  labaKotor: number | null;
  biayaOperasional: number | null;
  labaBersih: number | null;
  marginBersihPersen: number | null;
  kasMasuk: number | null;
  kasKeluar: number | null;
  kasBersih: number | null;
  saldoKas: number | null;
  piutangBelumLunas: number;
};

export function getSafeBisnisReport(
  raw: {
    penjualan: number;
    hpp: number;
    biayaOperasional: number;
    penjualanLunas: number;
    pembelianStokAtauBahan: number;
    saldoAwal: number;
    piutangBelumLunas: number;
  },
  sensitive: SensitiveSettings
): SafeBisnisReport {
  const pl = calculateProfitAndLoss({
    penjualan: raw.penjualan,
    hpp: raw.hpp,
    biayaOperasional: raw.biayaOperasional,
  });
  const cf = calculateCashFlow({
    saldoAwal: raw.saldoAwal,
    penjualanLunas: raw.penjualanLunas,
    biayaOperasional: raw.biayaOperasional,
    pembelianStokAtauBahan: raw.pembelianStokAtauBahan,
  });

  return {
    omzet: sensitive.see_revenue ? raw.penjualan : null,
    hpp: sensitive.see_hpp ? raw.hpp : null,
    labaKotor: sensitive.see_profit_margin && sensitive.see_hpp ? pl.labaKotor : null,
    biayaOperasional: sensitive.see_expenses ? raw.biayaOperasional : null,
    labaBersih: sensitive.see_profit_margin ? pl.labaBersih : null,
    marginBersihPersen: sensitive.see_profit_margin ? pl.marginBersihPersen : null,
    kasMasuk: sensitive.see_capital_balance ? cf.kasMasuk : null,
    kasKeluar: sensitive.see_capital_balance ? cf.kasKeluar : null,
    kasBersih: sensitive.see_capital_balance ? cf.kasBersih : null,
    saldoKas: sensitive.see_capital_balance ? cf.saldoAkhir : null,
    piutangBelumLunas: raw.piutangBelumLunas,
  };
}

export function aggregateBisnisPeriod(
  sales: BusinessSale[],
  expenses: BusinessExpense[],
  stockMovements: StockMovement[],
  startDate: string,
  endDate: string,
  initialCash: number = 0
) {
  let penjualan = 0;
  let penjualanLunas = 0;
  let piutangBelumLunas = 0;
  let hpp = 0;

  for (const s of sales) {
    if (s.deleted_at) continue;
    if (s.tanggal < startDate || s.tanggal > endDate) continue;
    penjualan += s.total;
    if (s.status_bayar === 'lunas') penjualanLunas += s.total;
    else piutangBelumLunas += s.total;
    for (const item of s.items) {
      hpp += item.hpp_beku;
    }
  }

  let biayaOperasional = 0;
  let pembelianBahan = 0;
  for (const e of expenses) {
    if (e.deleted_at) continue;
    if (e.tanggal < startDate || e.tanggal > endDate) continue;
    if (e.jenis === 'operasional') biayaOperasional += e.nominal;
    else pembelianBahan += e.nominal;
  }

  let pembelianStok = 0;
  for (const m of stockMovements) {
    const d = m.created_at.slice(0, 10);
    if (d < startDate || d > endDate) continue;
    if (m.jenis === 'masuk' && m.alasan !== 'Batal/Void penjualan') {
      pembelianStok += m.total_cost;
    }
  }

  return {
    penjualan,
    hpp,
    biayaOperasional,
    penjualanLunas,
    pembelianStokAtauBahan: pembelianBahan + pembelianStok,
    saldoAwal: initialCash,
    piutangBelumLunas,
  };
}

export function buildBisnisCharts(
  sales: BusinessSale[],
  expenses: BusinessExpense[],
  startDate: string,
  endDate: string,
  granularityOverride?: BucketGranularity
) {
  const granularity = granularityOverride ?? getBucketGranularity(startDate, endDate);
  const bucketMap = new Map<string, { label: string; penjualan: number; biaya: number; laba: number }>();

  const toKey = (dateStr: string) => {
    if (granularity === 'month') return dateStr.slice(0, 7);
    if (granularity === 'day') return dateStr;
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const day = dt.getUTCDay();
    dt.setUTCDate(dt.getUTCDate() + (day === 0 ? -6 : 1 - day));
    return dt.toISOString().slice(0, 10);
  };

  const toLabel = (k: string) => {
    if (granularity === 'month') {
      const [y, m] = k.split('-').map(Number);
      const monthLabel = SHORT_MONTHS_ID[(m - 1) % 12] ?? String(m);
      return `${monthLabel} ${String(y).slice(2)}`;
    }
    return formatShortDateId(k);
  };

  const ensure = (k: string) => {
    if (!bucketMap.has(k)) {
      bucketMap.set(k, { label: toLabel(k), penjualan: 0, biaya: 0, laba: 0 });
    }
    return bucketMap.get(k)!;
  };

  const productRevenue = new Map<string, number>();

  for (const s of sales) {
    if (s.deleted_at || s.tanggal < startDate || s.tanggal > endDate) continue;
    const b = ensure(toKey(s.tanggal));
    b.penjualan += s.total;
    const saleHpp = s.items.reduce((sum, i) => sum + i.hpp_beku, 0);
    b.biaya += saleHpp;
    b.laba += s.total - saleHpp;

    for (const item of s.items) {
      productRevenue.set(
        item.product_nama,
        (productRevenue.get(item.product_nama) ?? 0) + item.harga_jual * item.qty
      );
    }
  }

  for (const e of expenses) {
    if (e.deleted_at || e.tanggal < startDate || e.tanggal > endDate) continue;
    if (e.jenis !== 'operasional') continue;
    const b = ensure(toKey(e.tanggal));
    b.biaya += e.nominal;
    b.laba -= e.nominal;
  }

  const series = Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

  const topProducts = Array.from(productRevenue.entries())
    .map(([nama, omzet]) => ({ nama, omzet }))
    .sort((a, b) => b.omzet - a.omzet)
    .slice(0, 5);

  return { series, topProducts };
}
