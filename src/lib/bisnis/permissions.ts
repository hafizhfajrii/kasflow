export type BusinessType = 'kuliner' | 'toko' | 'jasa' | 'lainnya';
export type MemberRole = 'owner' | 'staf';
export type OptionalModuleKey =
  | 'produk'
  | 'penjualan'
  | 'stok'
  | 'utang_piutang'
  | 'simulasi_bep';

export type TabKey =
  | 'dashboard'
  | 'penjualan'
  | 'pengeluaran'
  | 'produk'
  | 'stok'
  | 'utang_piutang'
  | 'laporan';

export type CrudAction = 'create' | 'read' | 'update' | 'delete';
export type PermissionScope = 'own' | 'all';

export type TabPermission = {
  tab_key: TabKey;
  can_create: boolean;
  can_read: boolean;
  can_update: boolean;
  can_delete: boolean;
  scope: PermissionScope;
};

export type SensitiveSettings = {
  see_capital_balance: boolean;
  see_hpp: boolean;
  see_profit_margin: boolean;
  see_expenses: boolean;
  see_revenue: boolean;
};

export type BusinessMemberContext = {
  userId: string;
  peran: MemberRole;
  enabledModules: OptionalModuleKey[];
  permissions: TabPermission[];
  sensitive: SensitiveSettings;
};

export const ALL_OPTIONAL_MODULES: Array<{
  key: OptionalModuleKey;
  label: string;
  description: string;
}> = [
  { key: 'produk', label: 'Produk & HPP', description: 'Kelola produk produksi, dagang, dan jasa' },
  { key: 'penjualan', label: 'Penjualan', description: 'Catat penjualan per transaksi dan rekap harian' },
  { key: 'stok', label: 'Stok', description: 'Lacak stok masuk, keluar, dan batas minimum' },
  { key: 'utang_piutang', label: 'Utang & Piutang', description: 'Catat jatuh tempo dan cicilan (V2)' },
  { key: 'simulasi_bep', label: 'Simulasi Harga & BEP', description: 'Hitung harga jual dan titik impas (V2)' },
];

export const ALL_STAFF_TABS: Array<{ key: TabKey; label: string; moduleKey?: OptionalModuleKey }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'penjualan', label: 'Penjualan', moduleKey: 'penjualan' },
  { key: 'pengeluaran', label: 'Pengeluaran' },
  { key: 'produk', label: 'Produk', moduleKey: 'produk' },
  { key: 'stok', label: 'Stok', moduleKey: 'stok' },
  { key: 'utang_piutang', label: 'Utang & Piutang', moduleKey: 'utang_piutang' },
  { key: 'laporan', label: 'Laporan' },
];

export function getPresetModules(jenis: BusinessType): OptionalModuleKey[] {
  switch (jenis) {
    case 'kuliner':
      return ['produk', 'penjualan', 'stok'];
    case 'toko':
      return ['produk', 'penjualan', 'stok', 'utang_piutang'];
    case 'jasa':
      return ['produk', 'penjualan', 'utang_piutang'];
    case 'lainnya':
      return [];
  }
}

export function getDefaultKasirPermissions(): TabPermission[] {
  return ALL_STAFF_TABS.map((t) => {
    if (t.key === 'penjualan') {
      return { tab_key: t.key, can_create: true, can_read: true, can_update: false, can_delete: false, scope: 'own' };
    }
    if (t.key === 'produk' || t.key === 'stok' || t.key === 'dashboard') {
      return { tab_key: t.key, can_create: false, can_read: true, can_update: false, can_delete: false, scope: 'own' };
    }
    return { tab_key: t.key, can_create: false, can_read: false, can_update: false, can_delete: false, scope: 'own' };
  });
}

export function getDefaultSensitiveSettings(): SensitiveSettings {
  return {
    see_capital_balance: false,
    see_hpp: false,
    see_profit_margin: false,
    see_expenses: false,
    see_revenue: true,
  };
}

export function isTabModuleEnabled(tab: TabKey, enabledModules: OptionalModuleKey[]): boolean {
  const def = ALL_STAFF_TABS.find((t) => t.key === tab);
  if (!def?.moduleKey) return true;
  return enabledModules.includes(def.moduleKey);
}

export function canAccessTab(member: BusinessMemberContext, tab: TabKey): boolean {
  if (member.peran === 'owner') return isTabModuleEnabled(tab, member.enabledModules);
  if (!isTabModuleEnabled(tab, member.enabledModules)) return false;
  const perm = member.permissions.find((p) => p.tab_key === tab);
  return Boolean(perm?.can_read);
}

export function canPerformAction(
  member: BusinessMemberContext,
  tab: TabKey,
  action: CrudAction,
  recordCreatedBy?: string
): boolean {
  if (member.peran === 'owner') return true;
  if (!isTabModuleEnabled(tab, member.enabledModules)) return false;
  const perm = member.permissions.find((p) => p.tab_key === tab);
  if (!perm) return false;

  if (action === 'create') return perm.can_create;
  if (action === 'read') return perm.can_read;
  if (action === 'update') {
    if (!perm.can_update) return false;
    return perm.scope === 'all' || recordCreatedBy === member.userId;
  }
  if (action === 'delete') {
    if (!perm.can_delete) return false;
    return perm.scope === 'all' || recordCreatedBy === member.userId;
  }
  return false;
}

export function redactSensitiveProduct<
  T extends { hpp?: number | null; margin?: number | null },
>(product: T, sensitive: SensitiveSettings): Omit<T, 'hpp' | 'margin'> & { hpp: number | null; margin: number | null } {
  return {
    ...product,
    hpp: sensitive.see_hpp ? (product.hpp ?? null) : null,
    margin: sensitive.see_profit_margin ? (product.margin ?? null) : null,
  };
}
