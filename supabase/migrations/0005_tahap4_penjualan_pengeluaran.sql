-- Tahap 4: Penjualan, Item Penjualan (HPP beku), Pengeluaran & Transaksi Atomik RPC

CREATE TABLE IF NOT EXISTS public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  mode text NOT NULL CHECK (mode IN ('transaksi', 'rekap')),
  status_bayar text NOT NULL CHECK (status_bayar IN ('lunas', 'utang')),
  diskon bigint NOT NULL DEFAULT 0 CHECK (diskon >= 0),
  total bigint NOT NULL CHECK (total >= 0),
  catatan text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_sales_business_tanggal
  ON public.sales (business_id, tanggal DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id),
  qty integer NOT NULL CHECK (qty > 0),
  harga_jual bigint NOT NULL,
  hpp_beku bigint NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.business_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  tanggal date NOT NULL,
  jenis text NOT NULL CHECK (jenis IN ('operasional', 'pembelian_bahan')),
  kategori text NOT NULL,
  nominal bigint NOT NULL CHECK (nominal > 0),
  catatan text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_business_expenses_tanggal
  ON public.business_expenses (business_id, tanggal DESC)
  WHERE deleted_at IS NULL;

ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sales_select"
  ON public.sales FOR SELECT
  USING (public.has_perm(business_id, 'penjualan', 'read') AND deleted_at IS NULL);

CREATE POLICY "sales_insert"
  ON public.sales FOR INSERT
  WITH CHECK (public.has_perm(business_id, 'penjualan', 'create') AND created_by = auth.uid());

CREATE POLICY "sales_update"
  ON public.sales FOR UPDATE
  USING (public.has_perm(business_id, 'penjualan', 'update'));

CREATE POLICY "sale_items_select"
  ON public.sale_items FOR SELECT
  USING (public.has_perm(business_id, 'penjualan', 'read'));

CREATE POLICY "business_expenses_select"
  ON public.business_expenses FOR SELECT
  USING (public.has_perm(business_id, 'pengeluaran', 'read') AND deleted_at IS NULL);

CREATE POLICY "business_expenses_insert"
  ON public.business_expenses FOR INSERT
  WITH CHECK (public.has_perm(business_id, 'pengeluaran', 'create') AND created_by = auth.uid());

-- Atomic RPC: record sale + freeze HPP + deduct dagang stock + audit log
CREATE OR REPLACE FUNCTION public.record_business_sale(
  p_business_id uuid,
  p_tanggal date,
  p_mode text,
  p_status_bayar text,
  p_diskon bigint,
  p_catatan text,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sale_id uuid;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_hpp_beku bigint;
  v_gross bigint := 0;
  v_allow_neg boolean;
BEGIN
  IF NOT public.has_perm(p_business_id, 'penjualan', 'create') THEN
    RAISE EXCEPTION 'Tidak memiliki izin membuat penjualan';
  END IF;

  SELECT allow_negative_stock INTO v_allow_neg
  FROM public.businesses WHERE id = p_business_id;

  INSERT INTO public.sales (business_id, tanggal, mode, status_bayar, diskon, total, catatan, created_by)
  VALUES (p_business_id, p_tanggal, p_mode, p_status_bayar, GREATEST(0, p_diskon), 0, COALESCE(p_catatan, ''), auth.uid())
  RETURNING id INTO v_sale_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'qty')::integer;
    SELECT p.id, p.jenis, p.harga_jual, p.hpp_saat_ini, COALESCE(s.qty, 0) AS stok_qty, COALESCE(s.total_nilai, 0) AS stok_nilai
    INTO v_prod
    FROM public.products p
    LEFT JOIN public.stock_items s ON s.product_id = p.id
    WHERE p.id = (v_item->>'product_id')::uuid AND p.business_id = p_business_id;

    IF v_prod.jenis = 'dagang' THEN
      IF NOT v_allow_neg AND v_prod.stok_qty < v_qty THEN
        RAISE EXCEPTION 'Stok tidak mencukupi';
      END IF;
      IF v_prod.stok_qty > 0 THEN
        v_hpp_beku := ROUND((v_qty::numeric * v_prod.stok_nilai::numeric) / v_prod.stok_qty::numeric);
      ELSE
        v_hpp_beku := v_prod.hpp_saat_ini * v_qty;
      END IF;

      UPDATE public.stock_items
      SET qty = qty - v_qty,
          total_nilai = GREATEST(0, total_nilai - v_hpp_beku),
          updated_at = now()
      WHERE product_id = v_prod.id;

      INSERT INTO public.stock_movements (business_id, product_id, jenis, qty_delta, total_cost, alasan, created_by)
      VALUES (p_business_id, v_prod.id, 'keluar', -v_qty, v_hpp_beku, 'Penjualan ' || p_mode, auth.uid());
    ELSE
      v_hpp_beku := v_prod.hpp_saat_ini * v_qty;
    END IF;

    v_gross := v_gross + (v_prod.harga_jual * v_qty);
    INSERT INTO public.sale_items (sale_id, business_id, product_id, qty, harga_jual, hpp_beku)
    VALUES (v_sale_id, p_business_id, v_prod.id, v_qty, v_prod.harga_jual, v_hpp_beku);
  END LOOP;

  UPDATE public.sales
  SET total = GREATEST(0, v_gross - GREATEST(0, p_diskon))
  WHERE id = v_sale_id;

  INSERT INTO public.audit_log (business_id, user_id, table_name, row_id, action, after_data)
  VALUES (p_business_id, auth.uid(), 'sales', v_sale_id::text, 'insert', jsonb_build_object('total', GREATEST(0, v_gross - GREATEST(0, p_diskon))));

  RETURN v_sale_id;
END;
$$;
