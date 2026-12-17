import { describe, it, expect } from 'vitest';
import { hasExistingSalesOnDate, calculateSaleTotal } from '@/lib/bisnis/sales';

describe('Bisnis sales & Kasus Uji 11 (Rekap ganda)', () => {
  it('Kasus 11: detects existing active sales on the same date for daily recap warning', () => {
    const existing = [
      { id: 's1', tanggal: '2026-12-17', mode: 'transaksi' as const, deleted_at: null },
      { id: 's2', tanggal: '2026-12-16', mode: 'transaksi' as const, deleted_at: null },
      { id: 's3', tanggal: '2026-12-15', mode: 'transaksi' as const, deleted_at: '2026-12-15T10:00:00Z' },
    ];

    expect(hasExistingSalesOnDate(existing, '2026-12-17')).toBe(true);
    expect(hasExistingSalesOnDate(existing, '2026-12-15')).toBe(false); // voided does not trigger
    expect(hasExistingSalesOnDate(existing, '2026-12-18')).toBe(false);
  });

  it('calculates net sale total after discount without going below 0', () => {
    expect(calculateSaleTotal([{ harga_jual: 18_000, qty: 2 }], 6_000)).toBe(30_000);
    expect(calculateSaleTotal([{ harga_jual: 10_000, qty: 1 }], 50_000)).toBe(0);
  });
});
