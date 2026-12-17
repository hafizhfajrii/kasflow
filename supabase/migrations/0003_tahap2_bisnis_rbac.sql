-- Tahap 2: Usaha, Anggota, Modul, Izin Staf 2 Lapis, RLS & Audit Log

CREATE TABLE IF NOT EXISTS public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL,
  jenis_usaha text NOT NULL CHECK (jenis_usaha IN ('kuliner', 'toko', 'jasa', 'lainnya')),
  plan text NOT NULL DEFAULT 'personal',
  allow_negative_stock boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.business_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  peran text NOT NULL CHECK (peran IN ('owner', 'staf')),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- Satu akun hanya bisa tergabung aktif di satu usaha
CREATE UNIQUE INDEX IF NOT EXISTS idx_business_members_active_user
  ON public.business_members (user_id)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  peran text NOT NULL CHECK (peran IN ('owner', 'staf')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'used', 'cancelled')),
  used_by uuid REFERENCES auth.users(id),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_modules (
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  module_key text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  PRIMARY KEY (business_id, module_key)
);

CREATE TABLE IF NOT EXISTS public.staff_permissions (
  member_id uuid NOT NULL REFERENCES public.business_members(id) ON DELETE CASCADE,
  tab_key text NOT NULL,
  can_create boolean NOT NULL DEFAULT false,
  can_read boolean NOT NULL DEFAULT false,
  can_update boolean NOT NULL DEFAULT false,
  can_delete boolean NOT NULL DEFAULT false,
  scope text NOT NULL DEFAULT 'own' CHECK (scope IN ('own', 'all')),
  PRIMARY KEY (member_id, tab_key)
);

CREATE TABLE IF NOT EXISTS public.staff_sensitive (
  member_id uuid PRIMARY KEY REFERENCES public.business_members(id) ON DELETE CASCADE,
  see_capital_balance boolean NOT NULL DEFAULT false,
  see_hpp boolean NOT NULL DEFAULT false,
  see_profit_margin boolean NOT NULL DEFAULT false,
  see_expenses boolean NOT NULL DEFAULT false,
  see_revenue boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  table_name text NOT NULL,
  row_id text NOT NULL,
  action text NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_business_created
  ON public.audit_log (business_id, created_at DESC);

-- Helper SQL functions for RLS
CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = target_business_id
      AND user_id = auth.uid()
      AND deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner(target_business_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = target_business_id
      AND user_id = auth.uid()
      AND peran = 'owner'
      AND deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.has_perm(target_business_id uuid, target_tab text, target_action text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    public.is_owner(target_business_id)
    OR EXISTS (
      SELECT 1
      FROM public.business_members bm
      JOIN public.staff_permissions sp ON sp.member_id = bm.id
      WHERE bm.business_id = target_business_id
        AND bm.user_id = auth.uid()
        AND bm.deleted_at IS NULL
        AND sp.tab_key = target_tab
        AND (
          (target_action = 'create' AND sp.can_create)
          OR (target_action = 'read' AND sp.can_read)
          OR (target_action = 'update' AND sp.can_update)
          OR (target_action = 'delete' AND sp.can_delete)
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.can_see(target_business_id uuid, sensitive_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    public.is_owner(target_business_id)
    OR EXISTS (
      SELECT 1
      FROM public.business_members bm
      JOIN public.staff_sensitive ss ON ss.member_id = bm.id
      WHERE bm.business_id = target_business_id
        AND bm.user_id = auth.uid()
        AND bm.deleted_at IS NULL
        AND (
          (sensitive_key = 'capital_balance' AND ss.see_capital_balance)
          OR (sensitive_key = 'hpp' AND ss.see_hpp)
          OR (sensitive_key = 'profit_margin' AND ss.see_profit_margin)
          OR (sensitive_key = 'expenses' AND ss.see_expenses)
          OR (sensitive_key = 'revenue' AND ss.see_revenue)
        )
    );
$$;

-- Enable RLS on all Tahap 2 tables
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_sensitive ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "businesses_member_select"
  ON public.businesses FOR SELECT
  USING (public.is_business_member(id) AND deleted_at IS NULL);

CREATE POLICY "businesses_owner_update"
  ON public.businesses FOR UPDATE
  USING (public.is_owner(id))
  WITH CHECK (public.is_owner(id));

CREATE POLICY "business_members_select"
  ON public.business_members FOR SELECT
  USING (public.is_business_member(business_id) AND deleted_at IS NULL);

CREATE POLICY "business_members_owner_manage"
  ON public.business_members FOR ALL
  USING (public.is_owner(business_id))
  WITH CHECK (public.is_owner(business_id));

CREATE POLICY "invitations_owner_only"
  ON public.invitations FOR ALL
  USING (public.is_owner(business_id))
  WITH CHECK (public.is_owner(business_id));

CREATE POLICY "business_modules_member_select"
  ON public.business_modules FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY "business_modules_owner_manage"
  ON public.business_modules FOR ALL
  USING (public.is_owner(business_id))
  WITH CHECK (public.is_owner(business_id));

CREATE POLICY "staff_permissions_select"
  ON public.staff_permissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.id = member_id
        AND (bm.user_id = auth.uid() OR public.is_owner(bm.business_id))
    )
  );

CREATE POLICY "staff_permissions_owner_manage"
  ON public.staff_permissions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.id = member_id AND public.is_owner(bm.business_id)
    )
  );

CREATE POLICY "staff_sensitive_select"
  ON public.staff_sensitive FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.id = member_id
        AND (bm.user_id = auth.uid() OR public.is_owner(bm.business_id))
    )
  );

CREATE POLICY "staff_sensitive_owner_manage"
  ON public.staff_sensitive FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.business_members bm
      WHERE bm.id = member_id AND public.is_owner(bm.business_id)
    )
  );

CREATE POLICY "audit_log_owner_only_select"
  ON public.audit_log FOR SELECT
  USING (public.is_owner(business_id));
