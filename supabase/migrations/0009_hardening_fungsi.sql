-- Hardening seluruh fungsi SECURITY DEFINER: kunci search_path & cabut akses anon

ALTER FUNCTION public.is_business_member(uuid) SET search_path = public;
ALTER FUNCTION public.is_owner(uuid) SET search_path = public;
ALTER FUNCTION public.has_perm(uuid, text, text) SET search_path = public;
ALTER FUNCTION public.can_see(uuid, text) SET search_path = public;
ALTER FUNCTION public.record_business_sale(uuid, date, text, text, bigint, text, jsonb) SET search_path = public;
ALTER FUNCTION public.get_bisnis_product_summary(uuid) SET search_path = public;

REVOKE ALL ON FUNCTION public.is_business_member(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_owner(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_perm(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_see(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.record_business_sale(uuid, date, text, text, bigint, text, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_bisnis_product_summary(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_business_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_perm(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_see(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_business_sale(uuid, date, text, text, bigint, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_bisnis_product_summary(uuid) TO authenticated;

-- Fungsi baru di masa depan tidak otomatis bisa dipanggil anon
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;
