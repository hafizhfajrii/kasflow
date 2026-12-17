import { describe, it, expect } from 'vitest';
import {
  getPresetModules,
  getDefaultKasirPermissions,
  getDefaultSensitiveSettings,
  canAccessTab,
  canPerformAction,
  redactSensitiveProduct,
  type BusinessMemberContext,
} from '@/lib/bisnis/permissions';

describe('Bisnis presets & RBAC permissions', () => {
  it('returns correct default enabled modules per business type', () => {
    expect(getPresetModules('kuliner')).toEqual(['produk', 'penjualan', 'stok']);
    expect(getPresetModules('toko')).toEqual(['produk', 'penjualan', 'stok', 'utang_piutang']);
    expect(getPresetModules('jasa')).toEqual(['produk', 'penjualan', 'utang_piutang']);
    expect(getPresetModules('lainnya')).toEqual([]);
  });

  it('provides Kasir default permissions and sensitive toggles', () => {
    const perms = getDefaultKasirPermissions();
    const penjualan = perms.find((p) => p.tab_key === 'penjualan');
    const laporan = perms.find((p) => p.tab_key === 'laporan');

    expect(penjualan).toMatchObject({
      can_create: true,
      can_read: true,
      can_update: false,
      can_delete: false,
      scope: 'own',
    });
    expect(laporan).toMatchObject({
      can_create: false,
      can_read: false,
      can_update: false,
      can_delete: false,
    });

    const sensitive = getDefaultSensitiveSettings();
    expect(sensitive.see_hpp).toBe(false);
    expect(sensitive.see_profit_margin).toBe(false);
    expect(sensitive.see_capital_balance).toBe(false);
    expect(sensitive.see_expenses).toBe(false);
    expect(sensitive.see_revenue).toBe(true);
  });

  it('enforces owner full access vs staff tab/action/own-scope restrictions', () => {
    const owner: BusinessMemberContext = {
      userId: 'u-owner',
      peran: 'owner',
      enabledModules: ['produk', 'penjualan'],
      permissions: [],
      sensitive: getDefaultSensitiveSettings(),
    };
    expect(canAccessTab(owner, 'laporan')).toBe(true);
    expect(canPerformAction(owner, 'penjualan', 'delete', 'u-other')).toBe(true);

    const staff: BusinessMemberContext = {
      userId: 'u-staff',
      peran: 'staf',
      enabledModules: ['produk', 'penjualan'],
      permissions: [
        {
          tab_key: 'penjualan',
          can_create: true,
          can_read: true,
          can_update: true,
          can_delete: false,
          scope: 'own',
        },
      ],
      sensitive: getDefaultSensitiveSettings(),
    };

    expect(canAccessTab(staff, 'penjualan')).toBe(true);
    expect(canAccessTab(staff, 'stok')).toBe(false); // module off & no perm
    expect(canPerformAction(staff, 'penjualan', 'update', 'u-staff')).toBe(true);
    expect(canPerformAction(staff, 'penjualan', 'update', 'u-other')).toBe(false);
    expect(canPerformAction(staff, 'penjualan', 'delete', 'u-staff')).toBe(false);
  });

  it('redacts HPP and margin from product summary when staff lacks see_hpp', () => {
    const product = { id: 'p1', nama: 'Kopi Susu', harga_jual: 18000, hpp: 8000, margin: 55.56 };
    const redacted = redactSensitiveProduct(product, {
      ...getDefaultSensitiveSettings(),
      see_hpp: false,
      see_profit_margin: false,
    });
    expect(redacted.hpp).toBeNull();
    expect(redacted.margin).toBeNull();
    expect(redacted.harga_jual).toBe(18000);
  });
});
