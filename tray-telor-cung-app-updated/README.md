# Tray Telor CUNG — Aplikasi Pembukuan

Aplikasi pembukuan digital berbasis React, Vite, dan Firebase (Authentication + Cloud Firestore) untuk operasional Tray Telor CUNG:
- **Keseluruhan**: Ringkasan KPI, pengaturan saldo awal, rekap pembeli & kategori kas.
- **Produksi**: Pencatatan hasil tray, giling kardus (kg), rasio gram/tray, dan gaji karyawan harian & mingguan.
- **Pembelian Kardus**: Pencatatan kardus masuk (beli) dan keluar (giling) dengan perhitungan stok berjalan dan harga rata-rata bergerak (*moving average*).
- **Penjualan Rak Kertas**: Pencatatan penjualan per pembeli, harga satuan, total omzet, dan rata-rata harga jual.
- **Pembukuan Uang**: Buku kas masuk & keluar berkategori warna dengan saldo berjalan otomatis.
- **Format Angka Pemisah Ribuan (Titik)**: Seluruh input dan tampilan angka otomatis menggunakan format pemisah ribuan titik (`.`).
- **Export Excel (.xlsx)**: Unduh seluruh rekap ke file Excel multi-sheet.
