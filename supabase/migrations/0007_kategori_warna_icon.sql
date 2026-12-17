-- Tambah kolom warna dan icon pada categories

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS warna text NOT NULL DEFAULT '#0F766E',
  ADD COLUMN IF NOT EXISTS icon text NOT NULL DEFAULT 'Tag';
