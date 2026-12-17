'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  getDefaultKasirPermissions,
  getDefaultSensitiveSettings,
  getPresetModules,
  type BusinessMemberContext,
  type BusinessType,
  type MemberRole,
  type OptionalModuleKey,
  type SensitiveSettings,
  type TabPermission,
} from '@/lib/bisnis/permissions';
import type { Product, StockMovement } from '@/lib/finance/types';

const BISNIS_PREVIEW_KEY = 'kasflow-bisnis-preview-v1';

export type BusinessInfo = {
  id: string;
  nama: string;
  jenis_usaha: BusinessType;
  allow_negative_stock: boolean;
};

export type BusinessMember = {
  id: string;
  user_id: string;
  nama: string;
  peran: MemberRole;
  permissions: TabPermission[];
  sensitive: SensitiveSettings;
};

export type BusinessInvitation = {
  id: string;
  code: string;
  peran: MemberRole;
  status: 'pending' | 'used' | 'cancelled';
  expires_at: string;
};

export type AuditLogEntry = {
  id: string;
  user_nama: string;
  table_name: string;
  action: 'insert' | 'update' | 'delete';
  summary: string;
  created_at: string;
};

export type BusinessSaleItem = {
  product_id: string;
  product_nama: string;
  qty: number;
  harga_jual: number;
  hpp_beku: number;
};

export type BusinessSale = {
  id: string;
  tanggal: string;
  mode: 'transaksi' | 'rekap';
  status_bayar: 'lunas' | 'utang';
  diskon: number;
  total: number;
  items: BusinessSaleItem[];
  catatan: string;
  created_by: string;
  deleted_at?: string | null;
};

export type BusinessExpense = {
  id: string;
  tanggal: string;
  jenis: 'operasional' | 'pembelian_bahan';
  kategori: string;
  nominal: number;
  catatan: string;
  created_by: string;
  deleted_at?: string | null;
};

type BisnisState = {
  business: BusinessInfo | null;
  enabledModules: OptionalModuleKey[];
  members: BusinessMember[];
  invitations: BusinessInvitation[];
  auditLogs: AuditLogEntry[];
  activeMemberId: string; // lets user preview Owner vs Staff view on localhost
  products: Product[];
  stockMovements: StockMovement[];
  sales: BusinessSale[];
  expenses: BusinessExpense[];
  initialCash: number;
};

type BisnisContextValue = BisnisState & {
  currentMember: BusinessMemberContext;
  createBusiness: (nama: string, jenis: BusinessType) => void;
  toggleModule: (key: OptionalModuleKey) => void;
  toggleNegativeStock: () => void;
  createInvitation: (peran: MemberRole) => BusinessInvitation;
  cancelInvitation: (id: string) => void;
  addDemoStaff: (nama: string) => void;
  updateStaffPermission: (memberId: string, perm: TabPermission) => void;
  updateStaffSensitive: (memberId: string, sensitive: SensitiveSettings) => void;
  switchPreviewMember: (memberId: string) => void;
  addProduct: (product: Omit<Product, 'id'>) => void;
  recordStockPurchase: (productId: string, qty: number, totalCost: number, catatan: string) => { ok: boolean; error?: string };
  recordStockOpname: (productId: string, deltaQty: number, alasan: string) => { ok: boolean; error?: string };
  recordSale: (input: {
    tanggal: string;
    mode: 'transaksi' | 'rekap';
    status_bayar: 'lunas' | 'utang';
    diskon: number;
    items: Array<{ product_id: string; qty: number }>;
    catatan: string;
  }) => { ok: boolean; error?: string };
  markSalePaid: (saleId: string) => void;
  voidSale: (saleId: string) => void;
  addExpense: (input: Omit<BusinessExpense, 'id' | 'created_by'>) => void;
  voidExpense: (expenseId: string) => void;
};

const EMPTY_STATE: BisnisState = {
  business: null,
  enabledModules: [],
  members: [],
  invitations: [],
  auditLogs: [],
  activeMemberId: '',
  products: [],
  stockMovements: [],
  sales: [],
  expenses: [],
  initialCash: 0,
};

const BisnisContext = createContext<BisnisContextValue | null>(null);

export function BisnisProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BisnisState>(EMPTY_STATE);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(BISNIS_PREVIEW_KEY);
        if (raw) {
          setState({ ...EMPTY_STATE, ...(JSON.parse(raw) as Partial<BisnisState>) });
        }
      } catch {
        // ignore parse errors
      }
    });
  }, []);

  function commitState(updater: (prev: BisnisState) => BisnisState) {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(BISNIS_PREVIEW_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  function appendAudit(
    prev: BisnisState,
    table_name: string,
    action: 'insert' | 'update' | 'delete',
    summary: string
  ): AuditLogEntry[] {
    const actor = prev.members.find((m) => m.id === prev.activeMemberId)?.nama ?? 'owner';
    return [
      {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        user_nama: actor,
        table_name,
        action,
        summary,
        created_at: new Date().toISOString(),
      },
      ...prev.auditLogs,
    ].slice(0, 100);
  }

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];

  const currentMember: BusinessMemberContext = activeMember
    ? {
        userId: activeMember.user_id,
        peran: activeMember.peran,
        enabledModules: state.enabledModules,
        permissions: activeMember.permissions,
        sensitive: activeMember.sensitive,
      }
    : {
        userId: 'u-owner',
        peran: 'owner',
        enabledModules: state.enabledModules,
        permissions: [],
        sensitive: {
          see_capital_balance: true,
          see_hpp: true,
          see_profit_margin: true,
          see_expenses: true,
          see_revenue: true,
        },
      };

  function createBusiness(nama: string, jenis: BusinessType) {
    const ownerMember: BusinessMember = {
      id: 'mem-owner',
      user_id: 'u-owner',
      nama: 'Owner (Anda)',
      peran: 'owner',
      permissions: [],
      sensitive: {
        see_capital_balance: true,
        see_hpp: true,
        see_profit_margin: true,
        see_expenses: true,
        see_revenue: true,
      },
    };
    const preset = getPresetModules(jenis);
    commitState((prev) => ({
      ...prev,
      business: {
        id: `biz-${Date.now()}`,
        nama: nama.trim(),
        jenis_usaha: jenis,
        allow_negative_stock: false,
      },
      enabledModules: preset,
      members: [ownerMember],
      activeMemberId: ownerMember.id,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          user_nama: ownerMember.nama,
          table_name: 'businesses',
          action: 'insert',
          summary: `Membuat usaha "${nama.trim()}" (${jenis})`,
          created_at: new Date().toISOString(),
        },
      ],
    }));
  }

  function toggleModule(key: OptionalModuleKey) {
    commitState((prev) => {
      const exists = prev.enabledModules.includes(key);
      const enabledModules = exists
        ? prev.enabledModules.filter((k) => k !== key)
        : [...prev.enabledModules, key];
      return {
        ...prev,
        enabledModules,
        auditLogs: appendAudit(
          prev,
          'business_modules',
          'update',
          `Modul ${key} ${exists ? 'dimatikan' : 'dinyalakan'}`
        ),
      };
    });
  }

  function toggleNegativeStock() {
    commitState((prev) => {
      if (!prev.business) return prev;
      const nextVal = !prev.business.allow_negative_stock;
      return {
        ...prev,
        business: { ...prev.business, allow_negative_stock: nextVal },
        auditLogs: appendAudit(
          prev,
          'businesses',
          'update',
          `Stok negatif ${nextVal ? 'diizinkan' : 'dilarang'}`
        ),
      };
    });
  }

  function createInvitation(peran: MemberRole): BusinessInvitation {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const inv: BusinessInvitation = {
      id: `inv-${Date.now()}`,
      code,
      peran,
      status: 'pending',
      expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    };
    commitState((prev) => ({
      ...prev,
      invitations: [inv, ...prev.invitations],
      auditLogs: appendAudit(prev, 'invitations', 'insert', `Buat undangan ${peran} (${code})`),
    }));
    return inv;
  }

  function cancelInvitation(id: string) {
    commitState((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) => (i.id === id ? { ...i, status: 'cancelled' } : i)),
      auditLogs: appendAudit(prev, 'invitations', 'update', 'Batalkan undangan'),
    }));
  }

  function addDemoStaff(nama: string) {
    const staff: BusinessMember = {
      id: `mem-${Date.now()}`,
      user_id: `u-${Date.now()}`,
      nama: nama.trim(),
      peran: 'staf',
      permissions: getDefaultKasirPermissions(),
      sensitive: getDefaultSensitiveSettings(),
    };
    commitState((prev) => ({
      ...prev,
      members: [...prev.members, staff],
      auditLogs: appendAudit(prev, 'business_members', 'insert', `Tambah staf ${staff.nama}`),
    }));
  }

  function updateStaffPermission(memberId: string, perm: TabPermission) {
    commitState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              permissions: m.permissions.some((p) => p.tab_key === perm.tab_key)
                ? m.permissions.map((p) => (p.tab_key === perm.tab_key ? perm : p))
                : [...m.permissions, perm],
            }
          : m
      ),
      auditLogs: appendAudit(
        prev,
        'staff_permissions',
        'update',
        `Ubah izin tab ${perm.tab_key}`
      ),
    }));
  }

  function updateStaffSensitive(memberId: string, sensitive: SensitiveSettings) {
    commitState((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === memberId ? { ...m, sensitive } : m)),
      auditLogs: appendAudit(prev, 'staff_sensitive', 'update', 'Ubah izin data sensitif staf'),
    }));
  }

  function switchPreviewMember(memberId: string) {
    commitState((prev) => ({ ...prev, activeMemberId: memberId }));
  }

  function addProduct(product: Omit<Product, 'id'>) {
    const newProd: Product = { id: `prod-${Date.now()}`, ...product };
    commitState((prev) => ({
      ...prev,
      products: [...prev.products, newProd],
      auditLogs: appendAudit(prev, 'products', 'insert', `Tambah produk ${newProd.nama}`),
    }));
  }

  function recordStockPurchase(productId: string, qty: number, totalCost: number, catatan: string) {
    if (qty <= 0 || totalCost < 0) return { ok: false, error: 'Jumlah dan biaya harus valid.' };
    commitState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const prevQty = target.stok_qty;
      const prevVal = target.stok_nilai;
      // Moving average reset if stock <= 0 per design doc
      const newQty = prevQty + qty;
      const newVal = prevQty <= 0 ? totalCost : prevVal + totalCost;
      const newHpp = newQty > 0 ? Math.round(newVal / newQty) : target.hpp;

      const movement: StockMovement = {
        id: `stk-${Date.now()}`,
        product_id: productId,
        jenis: 'masuk',
        qty_delta: qty,
        total_cost: totalCost,
        alasan: catatan || 'Pembelian stok',
        created_at: new Date().toISOString(),
      };

      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? { ...p, stok_qty: newQty, stok_nilai: newVal, hpp: newHpp }
            : p
        ),
        stockMovements: [movement, ...prev.stockMovements],
        auditLogs: appendAudit(prev, 'stock_movements', 'insert', `Beli stok ${target.nama} (+${qty})`),
      };
    });
    return { ok: true };
  }

  function recordStockOpname(productId: string, deltaQty: number, alasan: string) {
    if (deltaQty === 0) return { ok: false, error: 'Selisih stok tidak boleh 0.' };
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return { ok: false, error: 'Produk tidak ditemukan.' };
    if (!state.business?.allow_negative_stock && prod.stok_qty + deltaQty < 0) {
      return { ok: false, error: 'Stok tidak boleh menjadi negatif.' };
    }

    commitState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const newQty = target.stok_qty + deltaQty;
      const unitAvg = target.stok_qty > 0 ? target.stok_nilai / target.stok_qty : target.hpp;
      const newVal = newQty <= 0 ? 0 : Math.max(0, Math.round(newQty * unitAvg));

      const movement: StockMovement = {
        id: `stk-${Date.now()}`,
        product_id: productId,
        jenis: 'penyesuaian',
        qty_delta: deltaQty,
        total_cost: Math.round(Math.abs(deltaQty) * unitAvg),
        alasan: alasan || 'Stok opname',
        created_at: new Date().toISOString(),
      };

      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stok_qty: newQty, stok_nilai: newVal } : p
        ),
        stockMovements: [movement, ...prev.stockMovements],
        auditLogs: appendAudit(
          prev,
          'stock_movements',
          'insert',
          `Opname ${target.nama} (${deltaQty > 0 ? '+' : ''}${deltaQty}: ${alasan})`
        ),
      };
    });
    return { ok: true };
  }

  function recordSale(input: {
    tanggal: string;
    mode: 'transaksi' | 'rekap';
    status_bayar: 'lunas' | 'utang';
    diskon: number;
    items: Array<{ product_id: string; qty: number }>;
    catatan: string;
  }): { ok: boolean; error?: string } {
    if (input.items.length === 0) return { ok: false, error: 'Pilih minimal 1 produk.' };

    // Validate stock for barang dagang
    for (const item of input.items) {
      const prod = state.products.find((p) => p.id === item.product_id);
      if (!prod) return { ok: false, error: 'Produk tidak ditemukan.' };
      if (prod.jenis === 'dagang' && !state.business?.allow_negative_stock && prod.stok_qty < item.qty) {
        return { ok: false, error: `Stok ${prod.nama} tidak mencukupi (sisa ${prod.stok_qty}).` };
      }
    }

    commitState((prev) => {
      let nextProducts = [...prev.products];
      const nextMovements = [...prev.stockMovements];
      const saleItems: BusinessSaleItem[] = [];
      let grossTotal = 0;

      for (const req of input.items) {
        const prod = nextProducts.find((p) => p.id === req.product_id)!;
        let frozenHppTotal = prod.hpp * req.qty;

        if (prod.jenis === 'dagang') {
          const avgUnit = prod.stok_qty > 0 ? prod.stok_nilai / prod.stok_qty : prod.hpp;
          frozenHppTotal = Math.round(avgUnit * req.qty);
          const newQty = prod.stok_qty - req.qty;
          const newVal = newQty <= 0 ? 0 : Math.max(0, prod.stok_nilai - frozenHppTotal);

          nextProducts = nextProducts.map((p) =>
            p.id === prod.id ? { ...p, stok_qty: newQty, stok_nilai: newVal } : p
          );
          nextMovements.unshift({
            id: `stk-${Date.now()}-${prod.id}`,
            product_id: prod.id,
            jenis: 'keluar',
            qty_delta: -req.qty,
            total_cost: frozenHppTotal,
            alasan: `Penjualan ${input.mode}`,
            created_at: new Date().toISOString(),
          });
        }

        grossTotal += prod.harga_jual * req.qty;
        saleItems.push({
          product_id: prod.id,
          product_nama: prod.nama,
          qty: req.qty,
          harga_jual: prod.harga_jual,
          hpp_beku: frozenHppTotal,
        });
      }

      const sale: BusinessSale = {
        id: `sale-${Date.now()}`,
        tanggal: input.tanggal,
        mode: input.mode,
        status_bayar: input.status_bayar,
        diskon: Math.max(0, input.diskon),
        total: Math.max(0, grossTotal - Math.max(0, input.diskon)),
        items: saleItems,
        catatan: input.catatan,
        created_by: currentMember.userId,
      };

      return {
        ...prev,
        products: nextProducts,
        stockMovements: nextMovements,
        sales: [sale, ...prev.sales],
        auditLogs: appendAudit(prev, 'sales', 'insert', `Catat penjualan Rp ${sale.total}`),
      };
    });

    return { ok: true };
  }

  function markSalePaid(saleId: string) {
    commitState((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === saleId ? { ...s, status_bayar: 'lunas' } : s)),
      auditLogs: appendAudit(prev, 'sales', 'update', 'Tandai penjualan lunas'),
    }));
  }

  function voidSale(saleId: string) {
    commitState((prev) => {
      const target = prev.sales.find((s) => s.id === saleId && !s.deleted_at);
      if (!target) return prev;

      let nextProducts = [...prev.products];
      const nextMovements = [...prev.stockMovements];

      for (const item of target.items) {
        const prod = nextProducts.find((p) => p.id === item.product_id);
        if (prod && prod.jenis === 'dagang') {
          const newQty = prod.stok_qty + item.qty;
          const newVal = prod.stok_nilai + item.hpp_beku;
          nextProducts = nextProducts.map((p) =>
            p.id === prod.id ? { ...p, stok_qty: newQty, stok_nilai: newVal } : p
          );
          nextMovements.unshift({
            id: `stk-void-${Date.now()}-${prod.id}`,
            product_id: prod.id,
            jenis: 'masuk',
            qty_delta: item.qty,
            total_cost: item.hpp_beku,
            alasan: 'Batal/Void penjualan',
            created_at: new Date().toISOString(),
          });
        }
      }

      return {
        ...prev,
        products: nextProducts,
        stockMovements: nextMovements,
        sales: prev.sales.map((s) =>
          s.id === saleId ? { ...s, deleted_at: new Date().toISOString() } : s
        ),
        auditLogs: appendAudit(prev, 'sales', 'delete', `Void penjualan Rp ${target.total}`),
      };
    });
  }

  function addExpense(input: Omit<BusinessExpense, 'id' | 'created_by'>) {
    const exp: BusinessExpense = {
      id: `exp-${Date.now()}`,
      ...input,
      created_by: currentMember.userId,
    };
    commitState((prev) => ({
      ...prev,
      expenses: [exp, ...prev.expenses],
      auditLogs: appendAudit(prev, 'business_expenses', 'insert', `Catat ${exp.jenis} Rp ${exp.nominal}`),
    }));
  }

  function voidExpense(expenseId: string) {
    commitState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === expenseId ? { ...e, deleted_at: new Date().toISOString() } : e
      ),
      auditLogs: appendAudit(prev, 'business_expenses', 'delete', 'Void pengeluaran'),
    }));
  }

  return (
    <BisnisContext.Provider
      value={{
        ...state,
        currentMember,
        createBusiness,
        toggleModule,
        toggleNegativeStock,
        createInvitation,
        cancelInvitation,
        addDemoStaff,
        updateStaffPermission,
        updateStaffSensitive,
        switchPreviewMember,
        addProduct,
        recordStockPurchase,
        recordStockOpname,
        recordSale,
        markSalePaid,
        voidSale,
        addExpense,
        voidExpense,
      }}
    >
      {children}
    </BisnisContext.Provider>
  );
}

export function useBisnis() {
  const ctx = useContext(BisnisContext);
  if (!ctx) throw new Error('useBisnis harus dipanggil di dalam BisnisProvider.');
  return ctx;
}

export function useBisnisOptional() {
  return useContext(BisnisContext);
}
