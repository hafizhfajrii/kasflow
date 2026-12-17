export function hasExistingSalesOnDate(
  sales: Array<{ tanggal: string; deleted_at?: string | null }>,
  tanggal: string
): boolean {
  return sales.some((s) => s.deleted_at == null && s.tanggal === tanggal);
}

export function calculateSaleTotal(
  items: Array<{ harga_jual: number; qty: number }>,
  diskon: number = 0
): number {
  const gross = items.reduce((sum, i) => sum + i.harga_jual * i.qty, 0);
  return Math.max(0, Math.round(gross - Math.max(0, diskon)));
}
