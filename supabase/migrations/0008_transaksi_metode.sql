-- Tambah kolom metode pembayaran (Cash, QRIS / E-Wallet, Transfer Bank, Kartu) pada transactions

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS metode text;
