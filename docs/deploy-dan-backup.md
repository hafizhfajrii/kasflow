# Panduan Deploy, Migrasi Supabase, & Backup KasFlow

## 1. Migrasi Database Supabase
Jalankan file migrasi berikut secara berurutan di **Supabase SQL Editor** (atau `supabase db push`):
1. `supabase/migrations/0001_tahap0_profiles_sessions.sql`
2. `supabase/migrations/0002_tahap1_harian.sql`
3. `supabase/migrations/0003_tahap2_bisnis_rbac.sql`
4. `supabase/migrations/0004_tahap3_produk_stok.sql`
5. `supabase/migrations/0005_tahap4_penjualan_pengeluaran.sql`
6. `supabase/migrations/0006_tahap5_laporan_rpc.sql`

## 2. Environment Variables (Lokal & Vercel)
Salin `.env.example` menjadi `.env.local` (untuk lokal) dan masukkan ketiga variabel berikut di **Vercel → Settings → Environment Variables**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(khusus server, jangan pernah diberi prefix `NEXT_PUBLIC_`)*

## 3. Backup & Uji Pemulihan
- Aktifkan **Daily Backups** di dashboard Supabase (atau jadwalkan `pg_dump` harian jika di paket Free).
- Lakukan minimal 1 kali uji restore ke project staging sebelum dibagikan ke teman.

## 4. Checklist Uji Perangkat (Sebelum Dibagikan)
- Lebar layar: `360 px` (HP), `768 px` (tablet), `1280 px` (desktop).
- Browser: Chrome Android, Safari iPhone (Add to Home Screen PWA), Chrome/Edge desktop.
- Uji keamanan: Login sebagai Staf (preset Kasir) dan pastikan HPP, Laba, Modal, dan Log Aktivitas tidak muncul di UI maupun response jaringan.
