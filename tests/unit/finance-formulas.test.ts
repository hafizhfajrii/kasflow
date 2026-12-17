import { describe, it, expect } from 'vitest';
import {
  calculateProductionHpp,
  calculateServiceHpp,
  calculateMarginAndMarkup,
  calculatePriceFromTargetMargin,
  calculateBep,
  applyMovingAveragePurchase,
  applyMovingAverageSale,
} from '@/lib/finance/formulas';

describe('PRD Kasus Uji 1-8 (Pure Finance Formulas)', () => {
  it('Kasus 1: HPP produksi batch 20 cup', () => {
    const res = calculateProductionHpp({
      bahan: 100_000,
      kemasan: 20_000,
      tenagaKerja: 30_000,
      overhead: 10_000,
      hasilPerBatch: 20,
    });
    expect(res.totalBiaya).toBe(160_000);
    expect(res.hppPerUnit).toBe(8_000);
  });

  it('Kasus 2: Margin dan markup (HPP 8.000, Harga 18.000)', () => {
    const res = calculateMarginAndMarkup({ hpp: 8_000, hargaJual: 18_000 });
    expect(res.labaPerUnit).toBe(10_000);
    expect(res.marginPersen).toBeCloseTo(55.56, 2);
    expect(res.markupPersen).toBeCloseTo(125, 2);
  });

  it('Kasus 3: Harga dari target margin 50%', () => {
    const harga = calculatePriceFromTargetMargin({ hpp: 8_000, targetMarginPersen: 50 });
    expect(harga).toBe(16_000);
  });

  it('Kasus 4: BEP unit dan BEP rupiah', () => {
    const res = calculateBep({
      biayaTetap: 3_000_000,
      hargaJual: 18_000,
      biayaVariabelPerUnit: 8_000,
    });
    expect(res.kontribusiPerUnit).toBe(10_000);
    expect(res.bepUnit).toBe(300);
    expect(res.bepRupiah).toBe(5_400_000);
  });

  it('Kasus 5-8: Moving average pembelian dan penjualan berurutan', () => {
    // Kasus 5: Beli 10 unit total 500.000
    const s1 = applyMovingAveragePurchase({ qty: 0, totalNilai: 0 }, { qty: 10, totalBiaya: 500_000 });
    expect(s1.qty).toBe(10);
    expect(s1.totalNilai).toBe(500_000);
    expect(s1.rataRataPerUnit).toBe(50_000);

    // Kasus 6: Jual 4 unit
    const j1 = applyMovingAverageSale(s1, 4);
    expect(j1.hppPenjualan).toBe(200_000);
    expect(j1.sisa.qty).toBe(6);
    expect(j1.sisa.totalNilai).toBe(300_000);

    // Kasus 7: Beli 20 unit total 1.100.000
    const s2 = applyMovingAveragePurchase(j1.sisa, { qty: 20, totalBiaya: 1_100_000 });
    expect(s2.qty).toBe(26);
    expect(s2.totalNilai).toBe(1_400_000);
    expect(s2.rataRataPerUnit).toBeCloseTo(53_846.15, 2);

    // Kasus 8: Jual 10 unit -> 10 * 1.400.000 / 26 = 538.461,538... -> 538.462
    const j2 = applyMovingAverageSale(s2, 10);
    expect(j2.hppPenjualan).toBe(538_462);
  });

  it('Jasa: HPP = bahan habis pakai + (tarif per jam * jam kerja)', () => {
    expect(calculateServiceHpp({ bahanHabisPakai: 25_000, tarifPerJam: 50_000, jamKerja: 2 })).toBe(125_000);
  });
});
