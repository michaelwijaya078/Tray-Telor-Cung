# Tray Telor CUNG — Aplikasi Pembukuan Web

Aplikasi pembukuan produksi & keuangan usaha pencetakan tray telur dengan fitur rekapitulasi, produksi, pembelian kardus (moving average), penjualan rak kertas, pembukuan uang ber-saldo berjalan, export Excel (.xlsx), backup/restore JSON, serta login & Cloud Sync Firebase.

## Cara Upload ke GitHub & Deploy ke Vercel
1. Ekstrak file ZIP ini di komputer Anda.
2. Buat repository baru di GitHub (misal `Tray-Telor-Cung`).
3. Upload **isi di dalam folder hasil ekstrak** (`index.html`, `package.json`, `public/`, `src/`, dll.) langsung ke halaman utama repository—jangan upload folder pembungkusnya.
4. Buka Vercel → **Add New Project** → pilih repository → klik **Deploy**.
5. Setelah website terbuka, klik tombol status Cloud / **Pengaturan Cloud** lalu tempel `firebaseConfig` dari Firebase Console.
