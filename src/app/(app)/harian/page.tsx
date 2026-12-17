export default function HarianPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">Ruang Harian</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Catatan keuangan pribadi Anda. Hanya terlihat oleh Anda sendiri.
        </p>
      </div>
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
        <p className="text-sm text-[var(--color-text-muted)]">
          Fondasi ruang Harian siap. Dompet, kategori, transaksi, dan grafik akan dibangun pada Tahap 1.
        </p>
      </div>
    </div>
  );
}
