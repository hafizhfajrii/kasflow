-- Tahap 5: RPC Ringkasan Produk & Laba Rugi dengan Penyaringan Data Sensitif

CREATE OR REPLACE FUNCTION public.get_bisnis_product_summary(p_business_id uuid)
RETURNS TABLE (
  id uuid,
  nama text,
  jenis text,
  harga_jual bigint,
  hpp_saat_ini bigint,
  satuan text,
  stok_qty integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  v_can_hpp boolean;
BEGIN
  IF NOT public.has_perm(p_business_id, 'produk', 'read') THEN
    RAISE EXCEPTION 'Tidak memiliki izin melihat produk';
  END IF;

  v_can_hpp := public.can_see(p_business_id, 'hpp');

  RETURN QUERY
  SELECT
    p.id,
    p.nama,
    p.jenis,
    p.harga_jual,
    CASE WHEN v_can_hpp THEN p.hpp_saat_ini ELSE NULL END AS hpp_saat_ini,
    p.satuan,
    COALESCE(s.qty, 0) AS stok_qty
  FROM public.products p
  LEFT JOIN public.stock_items s ON s.product_id = p.id
  WHERE p.business_id = p_business_id
    AND p.deleted_at IS NULL;
END;
$$;
