'use client';

import { useState, type FormEvent } from 'react';
import { Shield, Store, UserPlus, History, Eye } from 'lucide-react';
import {
  ALL_OPTIONAL_MODULES,
  ALL_STAFF_TABS,
  type BusinessType,
  type MemberRole,
  type TabPermission,
} from '@/lib/bisnis/permissions';
import { useBisnis } from '@/components/bisnis/BisnisProvider';

export default function PengaturanBisnisPage() {
  const {
    business,
    enabledModules,
    members,
    invitations,
    auditLogs,
    activeMemberId,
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
  } = useBisnis();

  const [bizName, setBizName] = useState('');
  const [bizType, setBizType] = useState<BusinessType>('kuliner');
  const [inviteRole, setInviteRole] = useState<MemberRole>('staf');
  const [staffName, setStaffName] = useState('');

  if (!business) {
    return (
      <div className="max-w-lg rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 space-y-4">
        <div className="flex items-center gap-2 text-[var(--color-primary)]">
          <Store className="h-5 w-5" />
          <h1 className="text-xl font-bold text-[var(--color-text)]">Buat Usaha Baru</h1>
        </div>
        <p className="text-sm text-[var(--color-text-muted)]">
          Pilih jenis usaha agar modul yang cocok aktif otomatis (bisa diubah kapan saja).
        </p>

        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!bizName.trim()) return;
            createBusiness(bizName, bizType);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="biz-name" className="block text-sm font-medium mb-1">
              Nama usaha
            </label>
            <input
              id="biz-name"
              required
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="contoh: Kopi Kenangan Senja"
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="biz-type" className="block text-sm font-medium mb-1">
              Jenis usaha
            </label>
            <select
              id="biz-type"
              value={bizType}
              onChange={(e) => setBizType(e.target.value as BusinessType)}
              className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm"
            >
              <option value="kuliner">Kuliner (Produk & HPP, Penjualan, Stok)</option>
              <option value="toko">Toko / Reseller (Produk & HPP, Penjualan, Stok, Utang)</option>
              <option value="jasa">Jasa (Produk & HPP, Penjualan, Utang)</option>
              <option value="lainnya">Lainnya (pilih modul sendiri)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            Buat Usaha
          </button>
        </form>
      </div>
    );
  }

  const staffMembers = members.filter((m) => m.peran === 'staf');

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{business.nama}</h1>
          <p className="text-sm text-[var(--color-text-muted)] capitalize">
            Jenis: {business.jenis_usaha} · Peran aktif: {currentMember.peran}
          </p>
        </div>

        {/* Simulasi Peran untuk uji izin di localhost */}
        {members.length > 1 && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs">
            <Eye className="h-4 w-4 text-[var(--color-primary)]" />
            <span>Simulasi lihat sebagai:</span>
            <select
              value={activeMemberId}
              onChange={(e) => switchPreviewMember(e.target.value)}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-xs font-semibold"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama} ({m.peran})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {currentMember.peran !== 'owner' ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 text-sm text-[var(--color-text-muted)]">
          Hanya Owner yang dapat mengatur modul, undangan, izin staf, dan melihat log aktivitas.
        </div>
      ) : (
        <>
          {/* Sistem Modul ala Stockbit */}
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
            <h2 className="text-base font-bold">Modul Usaha (Nyala/Mati Tanpa Hapus Data)</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {ALL_OPTIONAL_MODULES.map((mod) => {
                const active = enabledModules.includes(mod.key);
                return (
                  <label
                    key={mod.key}
                    className="flex items-start gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleModule(mod.key)}
                      className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <div>
                      <p className="text-sm font-semibold">{mod.label}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{mod.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={business.allow_negative_stock}
                onChange={toggleNegativeStock}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              Izinkan stok negatif saat penjualan barang dagang
            </label>
          </section>

          {/* Undangan & Anggota */}
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-base font-bold">Undang Anggota & Staf</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                className="min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
              >
                <option value="staf">Undang sebagai Staf</option>
                <option value="owner">Undang sebagai Owner</option>
              </select>
              <button
                type="button"
                onClick={() => createInvitation(inviteRole)}
                className="min-h-[44px] rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
              >
                Buat Kode Undangan (7 Hari)
              </button>
            </div>

            {invitations.length > 0 && (
              <ul className="divide-y divide-[var(--color-border)] text-sm">
                {invitations.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between py-2">
                    <div>
                      <span className="font-mono font-bold">{inv.code}</span> · {inv.peran} ·{' '}
                      <span className="text-xs text-[var(--color-text-muted)]">{inv.status}</span>
                    </div>
                    {inv.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => cancelInvitation(inv.id)}
                        className="text-xs font-medium text-[var(--color-expense)] hover:underline cursor-pointer"
                      >
                        Batalkan
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!staffName.trim()) return;
                addDemoStaff(staffName);
                setStaffName('');
              }}
              className="flex gap-2 pt-2 border-t border-[var(--color-border)]"
            >
              <input
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Tambah staf uji lokal (misal: kasir_siti)"
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl border border-[var(--color-border)] px-4 text-sm font-semibold hover:bg-[var(--color-bg)] cursor-pointer"
              >
                + Staf
              </button>
            </form>
          </section>

          {/* Izin 2 Lapis & Toggle Sensitif per Staf */}
          {staffMembers.map((staf) => (
            <section
              key={staf.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[var(--color-primary)]" />
                <h2 className="text-base font-bold">Izin Staf: {staf.nama}</h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-text-muted)]">
                      <th className="py-2 pr-3">Tab</th>
                      <th className="py-2 px-2">Buat (C)</th>
                      <th className="py-2 px-2">Lihat (R)</th>
                      <th className="py-2 px-2">Ubah (U)</th>
                      <th className="py-2 px-2">Hapus (D)</th>
                      <th className="py-2 pl-2">Cakupan U/D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {ALL_STAFF_TABS.map((tab) => {
                      const perm: TabPermission = staf.permissions.find(
                        (p) => p.tab_key === tab.key
                      ) ?? {
                        tab_key: tab.key,
                        can_create: false,
                        can_read: false,
                        can_update: false,
                        can_delete: false,
                        scope: 'own',
                      };
                      return (
                        <tr key={tab.key}>
                          <td className="py-2 pr-3 font-medium">{tab.label}</td>
                          {(['can_create', 'can_read', 'can_update', 'can_delete'] as const).map(
                            (field) => (
                              <td key={field} className="py-2 px-2">
                                <input
                                  type="checkbox"
                                  checked={perm[field]}
                                  onChange={() =>
                                    updateStaffPermission(staf.id, {
                                      ...perm,
                                      [field]: !perm[field],
                                    })
                                  }
                                  className="h-4 w-4 accent-[var(--color-primary)]"
                                />
                              </td>
                            )
                          )}
                          <td className="py-2 pl-2">
                            <select
                              value={perm.scope}
                              onChange={(e) =>
                                updateStaffPermission(staf.id, {
                                  ...perm,
                                  scope: e.target.value as 'own' | 'all',
                                })
                              }
                              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1"
                            >
                              <option value="own">Milik sendiri</option>
                              <option value="all">Semua</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 border-t border-[var(--color-border)] space-y-2">
                <p className="text-xs font-bold text-[var(--color-text-muted)]">
                  Data Sensitif yang Boleh Dilihat Staf Ini:
                </p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {(
                    [
                      ['see_revenue', 'Omzet & Penjualan'],
                      ['see_hpp', 'Harga Beli & HPP'],
                      ['see_profit_margin', 'Laba & Margin'],
                      ['see_expenses', 'Total Pengeluaran'],
                      ['see_capital_balance', 'Modal & Saldo Kas'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={staf.sensitive[key]}
                        onChange={() =>
                          updateStaffSensitive(staf.id, {
                            ...staf.sensitive,
                            [key]: !staf.sensitive[key],
                          })
                        }
                        className="h-4 w-4 accent-[var(--color-primary)]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </section>
          ))}

          {/* Audit Log (Owner Only) */}
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-base font-bold">Log Aktivitas (Khusus Owner)</h2>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)] text-xs">
                {auditLogs.slice(0, 15).map((log) => (
                  <li key={log.id} className="py-2 flex items-center justify-between gap-2">
                    <span>
                      <strong>{log.user_nama}</strong> · {log.summary}
                    </span>
                    <span className="text-[var(--color-text-muted)] shrink-0">
                      {new Date(log.created_at).toLocaleTimeString('id-ID')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
