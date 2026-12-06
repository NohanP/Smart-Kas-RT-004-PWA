# Kas Pintar RT 004 — Progressive Web App (Next.js)

Versi Progressive Web App (PWA) dari aplikasi **Kas Pintar RT 004 / RW 08 Kelurahan Jati, Pulogadung, Jakarta Timur**.

## Fitur Utama
- **Login Peran & PIN 4 Digit (RBAC):** Ketua RT, Bendahara RT, dan Sekretaris RT (PIN default: `1234`).
- **Beranda (Dashboard):** Ringkasan saldo kas operasional, pemasukan, pengeluaran, saldo kas kecil (BPKK), warga aktif, dan notifikasi tiket hapus.
- **Arus Kas Operasional:** Pencatatan pemasukan/pengeluaran, unggah foto nota, cetak kuitansi resmi (PDF/Print), dan filter periode bulanan.
- **Kas Kecil (BPKK):** Top Up kas kecil & pencatatan pengeluaran harian.
- **Data Warga & Pelaku Usaha:** Manajemen warga tetap, kontrak/kos, pelaku usaha, dan warung/PKL.
- **Laporan Rekapitulasi Bulanan:** Rekap per kategori, salin format teks WhatsApp, dan cetak PDF.
- **Tiket Penghapusan Data (Audit Trail):** Bendahara/Sekretaris mengajukan tiket penghapusan dengan alasan; Ketua RT menyetujui (hapus permanen) atau menolak dengan catatan.
- **Installable PWA:** Dilengkapi `manifest.json` dan Service Worker (`public/sw.js`) untuk instalasi di HP/Desktop serta cache offline.

## Cara Menjalankan di Lokal
1. Pastikan **Node.js 20+** sudah terpasang di komputer Anda ([nodejs.org](https://nodejs.org)).
2. Buka terminal di folder proyek ini:
   ```bash
   cd "C:\Users\Hi\Documents\Nohan\Smart-Kas-RT-PWA"
   npm install
   npm run dev
   ```
3. Buka browser ke `http://localhost:3000`.
4. Untuk menguji mode produksi & PWA:
   ```bash
   npm run build
   npm start
   ```

## Backend Neon PostgreSQL
PWA menggunakan database Neon yang sama dengan aplikasi Android. Connection string hanya dipakai di server; jangan pernah menambahkan prefix `NEXT_PUBLIC_` atau mengirimkannya ke browser.

1. Salin `.env.local.example` menjadi `.env.local` untuk pengembangan lokal, lalu isi `NEON_DATABASE_URL` dengan connection string Neon yang sama seperti di Android.
2. Buat `AUTH_SESSION_SECRET` acak dengan panjang minimal 32 karakter.
3. Isi `KETUA_RT_PIN`, `SEKRETARIS_RT_PIN`, dan `BENDAHARA_RT_PIN` dengan PIN awal masing-masing (4 digit). Setelah login, Ketua RT dapat mengganti PIN; hash PIN PWA disimpan di tabel `pwa_credentials`.
4. Jalankan `npm run dev`. Endpoint server membuat tabel Neon yang dibutuhkan bila belum ada. Data demo tidak diunggah otomatis ke database.

Set environment variable yang sama di Vercel sebelum deploy. Minimal: `NEON_DATABASE_URL`, `AUTH_SESSION_SECRET`, serta ketiga PIN awal di atas. Gunakan nilai rahasia dan jangan commit `.env.local`.

API menggunakan Neon SQL HTTP (`https://<host-neon>/sql`) seperti aplikasi Android, dengan kueri parameterized. Data warga, transaksi, tiket, dan profil disimpan di tabel yang sama; transaksi yang dihapus langsung menggunakan soft delete agar sesuai dengan Android.
