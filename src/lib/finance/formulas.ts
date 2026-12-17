export function calculateProductionHpp(input: {
  bahan: number;
  kemasan: number;
  tenagaKerja: number;
  overhead: number;
  hasilPerBatch: number;
}): { totalBiaya: number; hppPerUnit: number } {
  const totalBiaya = input.bahan + input.kemasan + input.tenagaKerja + input.overhead;
  if (input.hasilPerBatch <= 0) {
    throw new Error('Hasil per batch harus lebih dari 0.');
  }
  return {
    totalBiaya: Math.round(totalBiaya),
    hppPerUnit: Math.round(totalBiaya / input.hasilPerBatch),
  };
}

export function calculateServiceHpp(input: {
  bahanHabisPakai: number;
  tarifPerJam: number;
  jamKerja: number;
}): number {
  return Math.round(input.bahanHabisPakai + input.tarifPerJam * input.jamKerja);
}

export function calculateMarginAndMarkup(input: {
  hpp: number;
  hargaJual: number;
}): { labaPerUnit: number; marginPersen: number; markupPersen: number } {
  const labaPerUnit = Math.round(input.hargaJual - input.hpp);
  const marginPersen =
    input.hargaJual > 0 ? Number((((input.hargaJual - input.hpp) / input.hargaJual) * 100).toFixed(2)) : 0;
  const markupPersen =
    input.hpp > 0 ? Number((((input.hargaJual - input.hpp) / input.hpp) * 100).toFixed(2)) : 0;

  return { labaPerUnit, marginPersen, markupPersen };
}

export function calculatePriceFromTargetMargin(input: {
  hpp: number;
  targetMarginPersen: number;
}): number {
  const marginRatio = input.targetMarginPersen / 100;
  if (marginRatio >= 1) {
    throw new Error('Target margin harus kurang dari 100%.');
  }
  return Math.round(input.hpp / (1 - marginRatio));
}

export function calculateBep(input: {
  biayaTetap: number;
  hargaJual: number;
  biayaVariabelPerUnit: number;
}): { kontribusiPerUnit: number; bepUnit: number; bepRupiah: number } {
  const kontribusiPerUnit = Math.round(input.hargaJual - input.biayaVariabelPerUnit);
  if (kontribusiPerUnit <= 0) {
    throw new Error('Harga jual harus lebih besar dari biaya variabel per unit.');
  }
  const bepUnit = Math.ceil(input.biayaTetap / kontribusiPerUnit);
  const bepRupiah = Math.round(bepUnit * input.hargaJual);
  return { kontribusiPerUnit, bepUnit, bepRupiah };
}

export type StockState = {
  qty: number;
  totalNilai: number;
  rataRataPerUnit?: number;
};

export function applyMovingAveragePurchase(
  current: StockState,
  purchase: { qty: number; totalBiaya: number }
): StockState & { rataRataPerUnit: number } {
  if (purchase.qty <= 0) {
    throw new Error('Jumlah pembelian harus lebih dari 0.');
  }
  const newQty = current.qty + purchase.qty;
  const newNilai = current.qty <= 0 ? purchase.totalBiaya : current.totalNilai + purchase.totalBiaya;
  const rataRataPerUnit = newQty > 0 ? newNilai / newQty : 0;
  return {
    qty: newQty,
    totalNilai: Math.round(newNilai),
    rataRataPerUnit,
  };
}

export function applyMovingAverageSale(
  current: StockState,
  qtySold: number,
  fallbackHpp: number = 0
): { hppPenjualan: number; sisa: StockState & { rataRataPerUnit: number } } {
  if (qtySold <= 0) {
    throw new Error('Jumlah penjualan harus lebih dari 0.');
  }
  if (current.qty <= 0) {
    const hppPenjualan = Math.round(fallbackHpp * qtySold);
    return {
      hppPenjualan,
      sisa: {
        qty: current.qty - qtySold,
        totalNilai: 0,
        rataRataPerUnit: fallbackHpp,
      },
    };
  }

  // Exact unrounded average in intermediate step; round only on final line HPP
  const hppPenjualan = Math.round((qtySold * current.totalNilai) / current.qty);
  const sisaQty = current.qty - qtySold;
  const sisaNilai = sisaQty <= 0 ? 0 : Math.max(0, current.totalNilai - hppPenjualan);
  const rataRataPerUnit = sisaQty > 0 ? sisaNilai / sisaQty : current.totalNilai / current.qty;

  return {
    hppPenjualan,
    sisa: {
      qty: sisaQty,
      totalNilai: sisaNilai,
      rataRataPerUnit,
    },
  };
}
