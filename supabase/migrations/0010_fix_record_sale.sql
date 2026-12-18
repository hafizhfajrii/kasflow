-- Perbaikan validasi, filter deleted_at, row locking (FOR UPDATE), dan search_path pada record_business_sale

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
SET search_path = public
AS $function$
DECLARE
  v_sale_id uuid;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_hpp_beku bigint;
  v_gross bigint := 0;
  v_allow_neg boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Harus login';
  END IF;
  IF NOT public.has_perm(p_business_id, 'penjualan', 'create') THEN
    RAISE EXCEPTION 'Tidak memiliki izin membuat penjualan';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Item penjualan kosong';
  END IF;

  SELECT COALESCE(allow_negative_stock, false) INTO v_allow_neg
  FROM public.businesses WHERE id = p_business_id;

  INSERT INTO public.sales (business_id, tanggal, mode, status_bayar, diskon, total, catatan, created_by)
  VALUES (p_business_id, p_tanggal, p_mode, p_status_bayar, GREATEST(0, p_diskon), 0, COALESCE(p_catatan, ''), auth.uid())
  RETURNING id INTO v_sale_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'qty')::integer;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Qty harus lebih dari 0';
    END IF;

    SELECT p.id, p.jenis, p.harga_jual, p.hpp_saat_ini,
           COALESCE(s.qty, 0) AS stok_qty, COALESCE(s.total_nilai, 0) AS stok_nilai
    INTO v_prod
    FROM public.products p
    LEFT JOIN public.stock_items s ON s.product_id = p.id
    WHERE p.id = (v_item->>'product_id')::uuid
      AND p.business_id = p_business_id
      AND p.deleted_at IS NULL
    FOR UPDATE OF p;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan';
    END IF;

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
  VALUES (p_business_id, auth.uid(), 'sales', v_sale_id::text, 'insert',
          jsonb_build_object('total', GREATEST(0, v_gross - GREATEST(0, p_diskon))));

  RETURN v_sale_id;
END;
$function$;
