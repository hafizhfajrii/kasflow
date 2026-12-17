export type ProductType = 'produksi' | 'dagang' | 'jasa';

export type CostComponent = {
  id: string;
  komponen: 'bahan' | 'kemasan' | 'tenaga' | 'overhead';
  nama: string;
  biaya: number;
};

export type Product = {
  id: string;
  nama: string;
  jenis: ProductType;
  harga_jual: number;
  hpp: number;
  satuan: string;
  min_stok: number;
  stok_qty: number;
  stok_nilai: number;
  hasil_per_batch?: number;
  components?: CostComponent[];
};

export type StockMovement = {
  id: string;
  product_id: string;
  jenis: 'masuk' | 'keluar' | 'penyesuaian';
  qty_delta: number;
  total_cost: number;
  alasan: string;
  created_at: string;
};
