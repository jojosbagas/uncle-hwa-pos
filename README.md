# Uncle Hwa - Kasir

Aplikasi kasir Uncle Hwa Coffee, siap dipakai beneran. Data menu & transaksi tersimpan permanen di database (Supabase, gratis), dan website bisa diakses dari HP/tablet manapun setelah di-deploy (Vercel, gratis).

## LANGKAH 1 — Buat database (Supabase)

1. Buka https://supabase.com → daftar/login (bisa pakai akun Google)
2. Klik **New Project** → isi nama bebas (misal `uncle-hwa-pos`) → buat password database (simpan, tidak akan dipakai lagi) → pilih region **Southeast Asia (Singapore)** → klik **Create new project**
3. Tunggu ±2 menit sampai project selesai dibuat
4. Di sidebar kiri, klik **SQL Editor** → klik **New query**
5. Buka file `supabase-setup.sql` yang saya sediakan, copy semua isinya, paste ke SQL Editor
6. Klik **Run** (atau tekan Ctrl+Enter) → pastikan muncul "Success. No rows returned"
7. Di sidebar kiri, klik ikon gear **Project Settings** → **API**
8. Catat dua hal ini (akan dipakai di Langkah 2):
   - **Project URL** (contoh: `https://abcdefgh.supabase.co`)
   - **anon public key** (kode panjang di bagian "Project API keys")

## LANGKAH 2 — Siapkan file project

1. Download semua file project ini ke komputer kamu
2. Buka file `.env.example`, ganti namanya jadi `.env`
3. Isi dua baris di dalamnya dengan URL dan anon key dari Langkah 1:
   ```
   VITE_SUPABASE_URL=https://abcdefgh.supabase.co
   VITE_SUPABASE_ANON_KEY=isi_key_yang_kamu_copy_tadi
   ```
4. Simpan file

## LANGKAH 3 — Coba jalankan di komputer (opsional, untuk cek dulu)

Install Node.js dari https://nodejs.org kalau belum ada, lalu buka terminal di folder project ini:

```
npm install
npm run dev
```

Buka link yang muncul di terminal (biasanya `http://localhost:5173`) — kalau menu Uncle Hwa muncul dan bisa transaksi, berarti sudah nyambung ke database dengan benar.

## LANGKAH 4 — Deploy jadi website beneran (Vercel)

1. Buka https://vercel.com → daftar/login (bisa pakai akun GitHub atau Google)
2. Upload folder project ini ke GitHub dulu (cara termudah: buat repo baru di https://github.com/new, lalu drag semua file project ke halaman repo tersebut dan commit)
3. Di Vercel, klik **Add New → Project** → pilih repo GitHub yang baru dibuat
4. Sebelum klik Deploy, buka bagian **Environment Variables**, tambahkan dua baris ini (nilai sama seperti di file `.env`):
   - `VITE_SUPABASE_URL` → isi dengan Project URL kamu
   - `VITE_SUPABASE_ANON_KEY` → isi dengan anon key kamu
5. Klik **Deploy** → tunggu ±1-2 menit
6. Selesai — Vercel akan kasih link seperti `uncle-hwa-pos.vercel.app`, itulah alamat website kasir kamu, bisa dibuka dari HP/tablet di kasir manapun

## Kalau butuh domain sendiri (misal kasir.unclehwa.com)

Di dashboard Vercel project kamu → tab **Settings → Domains** → masukkan domain yang sudah kamu beli (dari Niagahoster, Domainesia, dll) → ikuti instruksi untuk mengatur DNS.

## Setelah live

- Tambah/ubah/hapus menu langsung dari halaman **Kelola Menu** di aplikasi — tidak perlu sentuh kode lagi
- Semua transaksi otomatis tersimpan dan bisa dilihat di **Riwayat** dan **Laporan**
- Kalau nanti butuh fitur tambahan (login kasir, cetak struk ke printer thermal, multi-cabang, dsb), tinggal beri tahu saya
