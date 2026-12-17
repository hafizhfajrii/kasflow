import { describe, it, expect } from 'vitest';
import {
  calculateProfitAndLoss,
  calculateCashFlow,
  getSafeBisnisReport,
} from '@/lib/bisnis/reports';
import { getDefaultSensitiveSettings } from '@/lib/bisnis/permissions';

describe('PRD Kasus Uji 9, 10, 12 (Bisnis Reports & Sensitive Redaction)', () => {
  it('Kasus 9: Laba rugi bulanan', () => {
    const pl = calculateProfitAndLoss({
      penjualan: 5_000_000,
      hpp: 2_000_000,
      biayaOperasional: 1_200_000,
    });
    expect(pl.labaKotor).toBe(3_000_000);
    expect(pl.labaBersih).toBe(1_800_000);
    expect(pl.marginBersihPersen).toBe(36);
  });

  it('Kasus 10: Laba berbeda dari kas (piutang 1.5M + beli bahan 2.3M)', () => {
    const cf = calculateCashFlow({
      saldoAwal: 0,
      penjualanLunas: 3_500_000, // 5.0M - 1.5M piutang
      biayaOperasional: 1_200_000,
      pembelianStokAtauBahan: 2_300_000,
    });
    expect(cf.kasMasuk).toBe(3_500_000);
    expect(cf.kasKeluar).toBe(3_500_000);
    expect(cf.kasBersih).toBe(0);
    expect(cf.saldoAkhir).toBe(0);
  });

  it('Kasus 12: Staf tanpa izin sensitif tidak menerima HPP, laba, dan biaya', () => {
    const sensitive = { ...getDefaultSensitiveSettings(), see_hpp: false, see_profit_margin: false, see_expenses: false, see_capital_balance: false, see_revenue: true };
    const report = getSafeBisnisReport({
      penjualan: 5_000_000,
      hpp: 2_000_000,
      biayaOperasional: 1_200_000,
      penjualanLunas: 3_500_000,
      pembelianStokAtauBahan: 2_300_000,
      saldoAwal: 1_000_000,
      piutangBelumLunas: 1_500_000,
    }, sensitive);

    expect(report.omzet).toBe(5_000_000);
    expect(report.hpp).toBeNull();
    expect(report.labaKotor).toBeNull();
    expect(report.labaBersih).toBeNull();
    expect(report.marginBersihPersen).toBeNull();
    expect(report.biayaOperasional).toBeNull();
    expect(report.saldoKas).toBeNull();
  });
});
