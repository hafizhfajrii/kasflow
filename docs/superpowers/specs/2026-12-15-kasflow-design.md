# KasFlow — Dokumen Desain Sistem

**Tanggal:** 15 Desember 2026  
**Status:** Disetujui  
**Skala Pekerjaan:** Proyek penuh (MVP Tahap 0–6, dilanjutkan V2 di Tahap 7+)

---

## 1. Maksud & Tujuan (Intent & Why)

**KasFlow** adalah aplikasi web (PWA) pencatat keuangan yang menyatukan dua ruang dalam satu akun: **Harian** (keuangan pribadi yang privat) dan **Bisnis** (keuangan usaha dengan perhitungan HPP, laba, dan arus kas).

- **Pemakai awal:** Dipakai sendiri dan teman dekat (tidak dijual dulu).
- **Kesiapan masa depan:** Data tiap usaha dan pengguna sudah dipisahkan secara ketat sejak awal (`business_id`, RLS, modul dinamis, kolom `plan`) agar kelak bisa dikomersialkan tanpa bongkar ulang arsitektur.

### Tujuan Produk
1. **Catat cepat (<10 detik):** Maksimal 3 ketukan dari Dashboard (tombol **+ Catat** → pilih jenis → isi nominal & simpan).
2. **Angka yang benar:** Laba, HPP, dan kas selalu ditampilkan berdampingan beserta selisihnya, karena laba tidak sama dengan uang tunai di kas.
3. **Fleksibel untuk berbagai usaha:** Mendukung produksi, barang dagang, dan jasa melalui sistem modul yang bisa dinyalakan/dimatikan Owner (ala Stockbit) tanpa menghapus data.
4. **Kontrol akses ketat:** Izin staf dua lapis (tab terlihat + C/R/U/D dengan cakupan milik sendiri/semua) dan toggle data sensitif yang ditegakkan di database (RLS & RPC), bukan sekadar di UI.

### Non-Goals & Anti-Goals (MVP)
- **Non-Goals (di luar cakupan awal):** Mode offline/sync ulang, bagi hasil antar owner, ekspor PDF/Excel (V2), banyak usaha per akun, multi-mata uang selain IDR, fitur spesifik industri (meja restoran, barcode, booking), pajak otomatis, integrasi bank/marketplace, scan struk/insight AI, pembayaran/langganan.
- **Anti-Goals:**
  - Kebocoran data sensitif (HPP, modal, laba, saldo dompet) ke staf yang tidak berizin melalui API/network response.
  - Inkonsistensi antara penjualan, stok, dan saldo kas (tersimpan setengah).
  - Ketidakcocokan perhitungan uang akibat floating-point atau logika hitung terduplikasi di komponen UI.

---

## 2. Batasan & Keputusan yang Dikunci (Constraints)

| Aspek | Keputusan |
| --- | --- |
| Stack | Next.js (App Router) + TypeScript, Tailwind CSS, Recharts, Supabase (Postgres, Auth, RLS), PWA, deploy ke Vercel |
| Mata uang | Rupiah (IDR) saja, disimpan sebagai `bigint` bilangan bulat (tanpa desimal) |
| Zona waktu | WIB (`Asia/Jakarta`), minggu dimulai Senin |
| Perangkat | Responsif mobile-first (360 px, 768 px, 1280 px), Chrome/Safari/Edge terbaru; tanpa mode offline (tampilkan layar "tidak ada koneksi" saat offline) |
| Usaha per akun | Satu akun pribadi (`Harian`) dan maksimal tergabung di **satu** usaha (`Bisnis`) via `UNIQUE(user_id)` di `business_members` |
| Autentikasi awal | **Tanpa email di UI.** Daftar & masuk hanya pakai `nama` (unik) + `password` (min. 8 karakter) |
| Navigasi & Catat cepat | Menu bawah di HP, menu samping di desktop; tombol **+ Catat** selalu terlihat dan membuka menu pilihan cepat sesuai ruang, modul aktif, dan izin pengguna |
| Bahasa | Indonesia |

---

## 3. Pendekatan Arsitektur yang Dipilih (Approaches)

### Opsi yang Dipertimbangkan
1. **Pendekatan A — Hybrid Terstruktur: Next.js Server Components/Actions + Modul Rumus TS Murni + Supabase RLS & Postgres RPC *(Dipilih)***
   - **Cara kerja:** Halaman & CRUD standar memakai Next.js App Router (Server Components untuk muat cepat <2 detik + Server Actions dengan sesi user agar RLS tetap berjalan). Semua rumus keuangan berada di satu modul TypeScript murni (`src/lib/finance/`) yang diuji unit test. Transaksi multi-tabel yang harus atomik (penjualan → stok → kas) dan query ringkasan sensitif (mengosongkan HPP/laba sesuai izin staf) dijalankan melalui Postgres RPC (`SECURITY DEFINER`/`INVOKER` dengan validasi `auth.uid()`). `service_role` hanya dipakai di server untuk operasi admin khusus (pemetaan username saat daftar/login jika perlu, owner reset password staf, rate-limit, manajemen sesi).
   - **Trade-off:** Memenuhi aturan RLS & keamanan data sensitif secara penuh, transaksi dijamin atomik di Postgres, namun perlu menjaga sinkronisasi migrasi SQL dengan tipe TypeScript.
2. **Pendekatan B — Server-Heavy (`service_role` di Next.js API/Actions, RLS minimal)**
   - **Trade-off:** Semua logika di TypeScript, tetapi melanggar aturan wajib PRD (RLS aktif & teruji per tabel) serta rawan kebocoran jika ada endpoint yang lupa cek izin.
3. **Pendekatan C — Client-Heavy (Browser langsung ke Supabase)**
   - **Trade-off:** Kode server minimal, tetapi tetap butuh server untuk auth tanpa email, reset password staf, dan rate-limit; serta lebih lambat untuk target muat Dashboard <2 detik di 4G.

**Alasan Memilih Pendekatan A:** Paling aman terhadap kebocoran data staf, menjamin atomisitas penjualan–stok–kas, mendukung SSR cepat, dan memisahkan rumus murni untuk pengujian ketat.

---

## 4. Keputusan Desain & Alur Utama

### 4.1 Autentikasi Tanpa Email & Manajemen Sesi
- **UI:** Pengguna hanya melihat input **Nama** (username unik, misal `budi_malang`) dan **Password** (min. 8 karakter). Tidak ada input email.
- **Mekanisme internal:** Server memetakan `nama` menjadi email internal deterministik (mis. `nama@kasflow.internal`) ke Supabase Auth tanpa verifikasi email. Data terikat ke `auth.users.id`, bukan ke nama. *(Keputusan desain: `nama` bersifat tetap/immutable di MVP; nama tampilan terpisah dapat ditambah di V2).*
- **Peringatan daftar:** Tampilkan peringatan bahwa tanpa email, lupa password tidak dapat dipulihkan mandiri; password staf dapat di-reset oleh Owner melalui fungsi server *(menghasilkan password sementara sekali lihat dan langsung mencabut sesi aktif staf tersebut)*.
- **Sesi multi-perangkat:** Mendukung login bersamaan di HP dan laptop. Pengaturan menyediakan ganti password (verifikasi password lama), tombol *"keluarkan dari semua perangkat lain"* (`signOut({ scope: 'others' })`), serta daftar perangkat aktif (dicatat di tabel sesi ringan / server) dengan opsi mengakhiri sesi tertentu.
- **Undangan & Pengeluaran Anggota:** Token acak (disimpan sebagai hash), berlaku 7 hari, sekali pakai, bisa dibatalkan Owner sebelum dipakai. `business_members` menggunakan partial unique index `WHERE deleted_at IS NULL` sehingga staf yang dikeluarkan tetap memiliki ruang Harian dan dapat bergabung ke usaha lain kelak.

### 4.2 Ruang Harian (Pribadi — MVP)
- **Privasi mutlak:** Hanya dapat diakses oleh `user_id = auth.uid()`. Tidak pernah terlihat oleh Owner/Staf usaha mana pun.
- **Fitur MVP:** Multi-dompet (tunai, bank, e-wallet) dengan saldo awal, transaksi pemasukan/pengeluaran, transfer antar dompet (tidak dihitung sebagai pemasukan/pengeluaran di grafik & total), kategori bawaan yang bisa ditambah/edit, konfirmasi jika pengeluaran membuat saldo dompet negatif, Dashboard (3 kartu + 3 grafik inti).
- **V2:** Transfer ke/dari usaha (prive/modal), budget, tagihan rutin, utang/piutang pribadi, target tabungan.

### 4.3 Ruang Bisnis: Sistem Modul & Preset
- **Modul wajib:** `Dashboard`, `Transaksi & Dompet`, `Laporan`.
- **Modul opsional:** `Produk & HPP`, `Penjualan`, `Stok`, `Utang & Piutang`, `Simulasi Harga & BEP`.
- Mematikan modul hanya menyembunyikan tab di UI; **data tetap tersimpan** dan muncul lagi saat dinyalakan.
- **Preset saat buat usaha:**
  - *Kuliner:* Produk & HPP, Penjualan, Stok.
  - *Toko / Reseller:* Produk & HPP, Penjualan, Stok, Utang & Piutang.
  - *Jasa:* Produk & HPP, Penjualan, Utang & Piutang.
  - *Lainnya:* Tidak ada modul opsional aktif otomatis.

### 4.4 Produk, HPP, dan Stok (Keputusan Opsi B untuk MVP)
- **Produk Produksi:** Resep bertindak sebagai **kalkulator HPP per batch** (komponen bahan, kemasan, tenaga kerja, overhead ÷ hasil per batch). Saat terjual, HPP dibekukan di `sale_items` tanpa memotong stok bahan baku otomatis di MVP (dapat ditingkatkan ke linked recipe di V2 tanpa migrasi destruktif).
- **Barang Dagang:** Memakai **Stok + HPP rata-rata bergerak (moving average)**. Pembelian baru menghitung ulang nilai stok & rata-rata per unit; penjualan mengurangi stok dan membekukan HPP saat transaksi dibuat.
- **Jasa:** HPP = bahan habis pakai + (tarif per jam × jam kerja).
- **Stok:** Penyesuaian manual (stok opname: rusak, hilang, selisih hitung), batas minimum per item (peringatan di Dashboard), stok tidak boleh negatif kecuali opsi tersebut diaktifkan Owner.
- **Stok Negatif *(Keputusan desain)*:** Jika Owner mengaktifkan stok negatif dan item dijual saat stok ≤ 0, `sale_items` membekukan HPP rata-rata terakhir yang diketahui (`0` jika belum pernah ada pembelian). Saat pembelian berikutnya masuk dari kondisi stok ≤ 0, rata-rata bergerak di-reset ke biaya pembelian baru agar tidak terjadi pembagian negatif.

### 4.5 Penjualan, Rekap Harian, Pengeluaran, & Koreksi Transaksi
- **Tombol `+ Catat`:** Di ruang Bisnis membuka menu pilihan cepat (mis. *Penjualan*, *Pengeluaran*, *Beli Stok*, *Transfer Dompet Bisnis*) yang otomatis tersaring oleh modul aktif dan izin staf.
- **Penjualan:** Mendukung *Per transaksi* (pilih produk, qty, diskon opsional rupiah per invoice/transaksi, lunas/utang, dompet tujuan) dan *Rekap harian* (total terjual per produk di akhir hari). Margin penjualan dihitung dari total penjualan bersih setelah diskon.
- **Status Bayar & Piutang di MVP *(Keputusan desain)*:** Penjualan di MVP mendukung status `lunas` dan `utang` (untuk memenuhi Kasus Uji 10) beserta aksi sederhana **"Tandai Lunas"** pada daftar penjualan yang mencatat kas masuk ke dompet. Modul penuh Utang/Piutang (utang pemasok, cicilan bertahap, daftar jatuh tempo) masuk V2 (Tahap 7+).
- **Perlindungan Rekap Ganda (Kasus Uji 11):** Jika rekap harian diisi pada tanggal yang sudah memiliki transaksi penjualan, sistem memblokir simpan langsung dan menampilkan dialog konfirmasi eksplisit. Rekap harian menggunakan HPP stok terkini saat dicatat.
- **Atomisitas & Koreksi (Void/Batalkan):** Penjualan, pembaruan stok, pembekuan HPP, dan mutasi kas/piutang dieksekusi dalam **satu transaksi database (Postgres RPC)**. Transaksi yang memengaruhi stok/kas bersifat **immutable** untuk angka/qty (hanya catatan yang boleh diedit); jika salah input, koreksi dilakukan melalui **Batalkan / Void (soft delete)** yang otomatis membuat pembalikan stok & saldo dompet tanpa menghitung ulang HPP penjualan lain yang sudah lewat.
- **Pengeluaran & Belanja Bahan Produksi:** Biaya operasional dipisah dari pembelian stok/bahan agar tidak mendouble-count biaya di Laba Rugi. Untuk usaha **Produksi/Kuliner (Opsi B)**, belanja bahan baku dicatat sebagai transaksi keluar **"Pembelian Bahan"** (mengurangi kas di Arus Kas, tidak masuk Biaya Operasional di Laba Rugi karena HPP sudah dihitung dari resep; selisihnya tampil pada rekonsiliasi Kas vs Laba).
- **Modal & Dompet Bisnis *(Keputusan desain)*:** Di MVP, modal usaha direpresentasikan melalui saldo awal dompet bisnis (dan kategori manual Tambah Modal / Prive di Bisnis), sementara transfer otomatis lintas ruang Harian ↔ Bisnis masuk V2. Transfer antar dompet Bisnis didukung di Tahap 4.

### 4.6 Izin Staf Dua Lapis & Data Sensitif
- **Lapis 1:** Visibilitas tab per staf.
- **Lapis 2:** Aksi `C / R / U / D` per tab, dengan cakupan Update/Delete default **"hanya catatan buatan sendiri"** (`created_by = auth.uid()`) atau **"semua catatan"**.
- **Preset staf baru ("Kasir"):** Penjualan (`C, R`), Produk (`R`), Stok (`R`), lainnya mati.
- **Toggle data sensitif (default staf):** Modal & saldo dompet (sembunyi), Harga beli & HPP (sembunyi), Laba & margin (sembunyi), Total pengeluaran (sembunyi), Omzet & total penjualan (tampil).
- **Penegakan:** RLS pada semua tabel, fungsi helper SQL `is_owner`, `has_perm`, `can_see`, plus RPC ringkasan yang mengosongkan (NULL/omit) kolom & agregat sensitif di server/DB. Soft delete (`deleted_at`) untuk penghapusan, serta `audit_log` (before/after) yang hanya bisa dilihat Owner. Perubahan izin berlaku langsung.

### 4.7 Rumus Keuangan Murni & 12 Kasus Uji Wajib
Semua rumus diimplementasikan sebagai fungsi murni di `src/lib/finance/` tanpa akses DB, memakai integer rupiah dengan pembulatan ke rupiah terdekat hanya di hasil akhir tiap baris transaksi:
- `HPP produksi = (bahan + kemasan + tenaga kerja + overhead) / hasil per batch`
- `Laba kotor = Penjualan - HPP`, `Laba bersih = Laba kotor - Biaya operasional`
- `Margin = Laba / Penjualan`, `Markup = (Harga - HPP) / HPP`
- `Harga target = HPP / (1 - margin target)`, `BEP unit = Biaya tetap / (Harga - Biaya variabel per unit)`

**Wajib lulus seluruh 12 kasus uji PRD sebelum UI terkait dibangun:**

| No | Kasus | Input | Hasil yang diharapkan |
| --- | --- | --- | --- |
| 1 | HPP produksi | Batch 20 cup: bahan Rp 100.000, kemasan Rp 20.000, tenaga kerja Rp 30.000, overhead Rp 10.000 | Total Rp 160.000; HPP per cup Rp 8.000 |
| 2 | Margin dan markup | HPP Rp 8.000, harga jual Rp 18.000 | Laba per unit Rp 10.000; margin 55,56%; markup 125% |
| 3 | Harga dari target margin | HPP Rp 8.000, target margin 50% | Harga Rp 16.000 |
| 4 | BEP | Biaya tetap Rp 3.000.000, harga Rp 18.000, biaya variabel Rp 8.000/unit | Kontribusi Rp 10.000/unit; BEP 300 unit; BEP rupiah Rp 5.400.000 |
| 5 | Moving average, beli 1 | Beli 10 unit total Rp 500.000 (termasuk ongkir) | Rata-rata Rp 50.000/unit |
| 6 | Moving average, jual 1 | Jual 4 unit | HPP penjualan Rp 200.000; sisa 6 unit senilai Rp 300.000 |
| 7 | Moving average, beli 2 | Beli 20 unit total Rp 1.100.000 | Stok 26 unit senilai Rp 1.400.000 (rata-rata Rp 53.846,15/unit) |
| 8 | Moving average, jual 2 | Jual 10 unit | HPP penjualan Rp 538.462 (dibulatkan di akhir) |
| 9 | Laba rugi bulanan | Penjualan Rp 5.000.000, HPP Rp 2.000.000, biaya operasional Rp 1.200.000 | Laba kotor Rp 3.000.000; laba bersih Rp 1.800.000; margin bersih 36% |
| 10 | Laba berbeda dari kas | Kasus 9 + piutang belum dibayar Rp 1.500.000, beli bahan tunai Rp 2.300.000 | Kas masuk Rp 3.500.000; kas keluar Rp 3.500.000; kas bersih Rp 0 walau laba Rp 1.800.000 |
| 11 | Rekap ganda | Rekap harian diisi pada tanggal yang sudah punya transaksi | Peringatan tampil, simpan butuh konfirmasi |
| 12 | Izin sensitif | Staf tanpa izin HPP memanggil ringkasan produk | Respons server tidak memuat kolom HPP dan margin |

### 4.8 Dashboard, Grafik, & Tema Visual
- **Dashboard:** Kartu ringkasan atas dengan perbandingan periode sebelumnya + **3 grafik inti per ruang** (Recharts), filter periode (`Hari ini`, `Minggu ini`, `Bulan ini`, `Tahun ini`, `Kustom`) dengan pengelompokan otomatis (≤14 hari: harian; ≤3 bulan: mingguan mulai Senin; >3 bulan: bulanan).
- **Rincian 3 Grafik Inti:**
  - *Ruang Harian:* (1) Pemasukan vs Pengeluaran per periode (batang berpasangan), (2) Pengeluaran per kategori (donat, maks 6 irisan + "Lainnya"), (3) Tren saldo (garis).
  - *Ruang Bisnis:* (1) Penjualan vs Biaya per periode (batang berpasangan), (2) Tren laba bersih (garis), (3) Produk terlaris (batang horizontal, maks 5).
- **Grafik sensitif:** Hanya dirender & dikirim datanya jika `can_see` mengizinkan.
- **Tema:** Design token CSS/Tailwind terpusat (Teal `#0F766E` / `#2DD4BF` sebagai warna utama, terpisah dari warna pemasukan `#16A34A` / `#4ADE80` dan pengeluaran `#E11D48` / `#FB7185`), tanda `+`/`−` atau panah untuk aksesibilitas, font `Plus Jakarta Sans` / `Inter` dengan `tabular-nums`, target sentuh min. 44 px.

---

## 5. Rencana Tahapan (MVP & Lanjutan)

- **Tahap 0 — Fondasi:** Proyek Next.js + Supabase, migrasi awal (`profiles`, sesi), daftar/masuk tanpa email, layout responsif, pengalih ruang Harian/Bisnis, PWA dasar, unit test runner.
- **Tahap 1 — Ruang Harian:** Dompet, kategori, transaksi, transfer antar dompet, Dashboard Harian + 3 grafik.
- **Tahap 2 — Usaha, Anggota, RLS, & Audit:** Buat usaha + preset modul, undangan token, Owner & Staf, izin 2 lapis, toggle sensitif, tes RLS, `audit_log`.
- **Tahap 3 — Produk, HPP, & Stok:** Modul rumus murni + Kasus Uji 1–8, produk (produksi/dagang/jasa), komponen biaya, stok & pergerakan moving average, stok opname.
- **Tahap 4 — Penjualan & Pengeluaran:** RPC transaksi atomik penjualan (per transaksi & rekap harian + Kasus Uji 11), pengeluaran operasional, dompet bisnis.
- **Tahap 5 — Laporan & Dashboard Bisnis:** Laba rugi, arus kas (Kasus Uji 9 & 10), kartu angka, 3 grafik Bisnis, filter periode, verifikasi Kasus Uji 12 (izin sensitif).
- **Tahap 6 — Pengerasan:** Backup & uji pemulihan, rate-limit login & undangan, uji lintas perangkat (360/768/1280 px, Chrome/Safari/Edge), uji bersama 1–2 teman.
- **Tahap 7+ (V2):** Utang & piutang UI, simulasi harga & BEP UI, transfer pribadi–usaha, budget, tagihan rutin, target tabungan, ekspor PDF/Excel.

---

## 6. Yang Diserahkan ke Implementer (Left to the Builder)

1. Struktur folder detail di `src/` dan konvensi penamaan file migrasi Supabase (`supabase/migrations/`).
2. Pemilihan library pendukung ringan (mis. validasi skema `zod`, test runner `vitest`, ikon `lucide-react`, utilitas tanggal `date-fns` dengan `Asia/Jakarta`).
3. Detail implementasi komponen UI (bottom sheet `+ Catat`, input nominal pemisah ribuan, empty state) selama memenuhi token warna, target sentuh 44 px, dan batas ≤3 ketukan.
4. Pengaturan `manifest.json` dan service worker minimal untuk PWA (halaman fallback offline tanpa cache transaksi offline).
