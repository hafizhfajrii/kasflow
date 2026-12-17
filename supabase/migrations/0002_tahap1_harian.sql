-- Tahap 1: Ruang Harian (wallets, categories, transactions)

CREATE TABLE IF NOT EXISTS public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  space text NOT NULL CHECK (space IN ('harian', 'bisnis')),
  business_id uuid,
  nama text NOT NULL,
  jenis text NOT NULL CHECK (jenis IN ('tunai', 'bank', 'ewallet')),
  saldo_awal bigint NOT NULL DEFAULT 0,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_wallets_user_space
  ON public.wallets (user_id, space)
  WHERE deleted_at IS NULL;

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wallets_harian_own_select"
  ON public.wallets FOR SELECT
  USING (space = 'harian' AND user_id = auth.uid() AND deleted_at IS NULL);

CREATE POLICY "wallets_harian_own_insert"
  ON public.wallets FOR INSERT
  WITH CHECK (space = 'harian' AND user_id = auth.uid() AND created_by = auth.uid());

CREATE POLICY "wallets_harian_own_update"
  ON public.wallets FOR UPDATE
  USING (space = 'harian' AND user_id = auth.uid())
  WITH CHECK (space = 'harian' AND user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  space text NOT NULL CHECK (space IN ('harian', 'bisnis')),
  business_id uuid,
  nama text NOT NULL,
  jenis text NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
  is_default boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_categories_user_space
  ON public.categories (user_id, space)
  WHERE deleted_at IS NULL;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "categories_harian_own_select"
  ON public.categories FOR SELECT
  USING (space = 'harian' AND user_id = auth.uid() AND deleted_at IS NULL);

CREATE POLICY "categories_harian_own_insert"
  ON public.categories FOR INSERT
  WITH CHECK (space = 'harian' AND user_id = auth.uid() AND created_by = auth.uid());

CREATE POLICY "categories_harian_own_update"
  ON public.categories FOR UPDATE
  USING (space = 'harian' AND user_id = auth.uid())
  WITH CHECK (space = 'harian' AND user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  space text NOT NULL CHECK (space IN ('harian', 'bisnis')),
  business_id uuid,
  wallet_id uuid NOT NULL REFERENCES public.wallets(id),
  to_wallet_id uuid REFERENCES public.wallets(id),
  jenis text NOT NULL CHECK (jenis IN ('masuk', 'keluar', 'transfer')),
  nominal bigint NOT NULL CHECK (nominal > 0),
  category_id uuid REFERENCES public.categories(id),
  tanggal date NOT NULL,
  catatan text NOT NULL DEFAULT '',
  sumber text NOT NULL DEFAULT 'manual',
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT transfer_needs_target CHECK (
    (jenis = 'transfer' AND to_wallet_id IS NOT NULL AND to_wallet_id <> wallet_id)
    OR (jenis <> 'transfer' AND to_wallet_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_transactions_harian_user_tanggal
  ON public.transactions (user_id, tanggal DESC)
  WHERE space = 'harian' AND deleted_at IS NULL;

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transactions_harian_own_select"
  ON public.transactions FOR SELECT
  USING (space = 'harian' AND user_id = auth.uid() AND deleted_at IS NULL);

CREATE POLICY "transactions_harian_own_insert"
  ON public.transactions FOR INSERT
  WITH CHECK (space = 'harian' AND user_id = auth.uid() AND created_by = auth.uid());

CREATE POLICY "transactions_harian_own_update"
  ON public.transactions FOR UPDATE
  USING (space = 'harian' AND user_id = auth.uid())
  WITH CHECK (space = 'harian' AND user_id = auth.uid());
