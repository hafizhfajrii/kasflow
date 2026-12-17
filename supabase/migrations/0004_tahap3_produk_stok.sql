-- Tahap 3: Produk, Komponen Biaya HPP, Stok & Pergerakan Stok

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  nama text NOT NULL,
  jenis text NOT NULL CHECK (jenis IN ('produksi', 'dagang', 'jasa')),
  harga_jual bigint NOT NULL DEFAULT 0,
  hpp_saat_ini bigint NOT NULL DEFAULT 0,
  satuan text NOT NULL DEFAULT 'pcs',
  batas_min_stok integer NOT NULL DEFAULT 0,
  hasil_per_batch integer NOT NULL DEFAULT 1,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.product_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  komponen text NOT NULL CHECK (komponen IN ('bahan', 'kemasan', 'tenaga', 'overhead')),
  nama text NOT NULL,
  biaya bigint NOT NULL DEFAULT 0,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_items (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  qty integer NOT NULL DEFAULT 0,
  total_nilai bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  jenis text NOT NULL CHECK (jenis IN ('masuk', 'keluar', 'penyesuaian')),
  qty_delta integer NOT NULL,
  total_cost bigint NOT NULL DEFAULT 0,
  alasan text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "products_select"
  ON public.products FOR SELECT
  USING (public.has_perm(business_id, 'produk', 'read') AND deleted_at IS NULL);

CREATE POLICY "products_insert"
  ON public.products FOR INSERT
  WITH CHECK (public.has_perm(business_id, 'produk', 'create') AND created_by = auth.uid());

CREATE POLICY "products_update"
  ON public.products FOR UPDATE
  USING (public.has_perm(business_id, 'produk', 'update'));

-- Komponen biaya HPP hanya boleh dibaca/diubah jika can_see('hpp') atau owner
CREATE POLICY "product_costs_sensitive_select"
  ON public.product_costs FOR SELECT
  USING (public.can_see(business_id, 'hpp'));

CREATE POLICY "product_costs_owner_write"
  ON public.product_costs FOR ALL
  USING (public.is_owner(business_id))
  WITH CHECK (public.is_owner(business_id));

CREATE POLICY "stock_items_select"
  ON public.stock_items FOR SELECT
  USING (public.has_perm(business_id, 'stok', 'read'));

CREATE POLICY "stock_movements_select"
  ON public.stock_movements FOR SELECT
  USING (public.has_perm(business_id, 'stok', 'read') AND deleted_at IS NULL);

CREATE POLICY "stock_movements_insert"
  ON public.stock_movements FOR INSERT
  WITH CHECK (public.has_perm(business_id, 'stok', 'create') AND created_by = auth.uid());
