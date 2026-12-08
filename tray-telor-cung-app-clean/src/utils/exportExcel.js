import * as XLSX from 'xlsx';
import { computeKardusLedger, computeMonthMetrics } from './calculations';

export function exportTrayExcel(monthData) {
  const wb = XLSX.utils.book_new();
  const metrics = computeMonthMetrics(monthData);
  const kardus = computeKardusLedger(monthData);

  // 1. Keseluruhan
  const recapRows = [
    ['REKAPAN TRAY TELOR CUNG', monthData.periodeBulan],
    [],
    ['Metrik', 'Nilai'],
    ['Total Produksi Tray (Lembar)', metrics.totalTray],
    ['Total Giling Kardus (Kg)', metrics.totalGilingKg],
    ['Efisiensi Kardus (Gram / Tray)', Number(metrics.gramPerTray.toFixed(1))],
    ['Total Penjualan Tray (Lembar)', metrics.totalJualTray],
    ['Rata-rata Harga Jual (Rp/Lembar)', Math.round(metrics.avgHargaJual)],
    ['Total Omzet Penjualan (Rp)', metrics.totalOmzet],
    [],
    ['Rincian Biaya Produksi & Operasional', 'Nominal (Rp)'],
    ['Biaya Kardus Terpakai', metrics.biayaKardusTerpakai],
    ['Gaji Karyawan', metrics.biayaGajiEfektif],
    ['Solar', metrics.biayaSolar],
    ['PLN', metrics.biayaPLN],
    ['Makan', metrics.biayaMakan],
    ['Perawatan Mesin', metrics.biayaMesin],
    ['Lain-Lain', metrics.biayaLain],
    ['Total Biaya Produksi', metrics.totalBiayaProduksi],
    ['HPP Modal per Lembar Tray (Rp)', Math.round(metrics.hppPerTray)],
    ['Estimasi Laba Bersih (Rp)', metrics.labaBersih],
    ['Saldo Akhir Kas (Rp)', metrics.saldoAkhirKas],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(recapRows), 'Keseluruhan');

  // 2. Produksi
  const prodRows = [
    ['Tanggal', 'Hasil Tray (Lembar)', 'Giling Kardus (Kg)', 'Gram / Tray', 'Gaji Karyawan (Rp)', 'Catatan'],
    ...(monthData.produksi || []).map((p) => [
      p.tanggal,
      Number(p.hasilTray) || 0,
      Number(p.gilingKg) || 0,
      p.hasilTray > 0 ? Number(((p.gilingKg * 1000) / p.hasilTray).toFixed(1)) : 0,
      Number(p.gaji) || 0,
      p.catatan || '',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(prodRows), 'Produksi');

  // 3. Pembelian Kardus
  const kardusRows = [
    ['Tanggal', 'Keterangan / Supplier', 'Beli (Kg)', 'Giling (Kg)', 'Stok (Kg)', 'Nilai Stok (Rp)', 'Harga Rata2/Kg', 'Biaya Terpakai (Rp)'],
    ['Saldo Awal', '-', 0, 0, kardus.stokAwalKg, kardus.nilaiAwalRp, kardus.stokAwalKg > 0 ? Math.round(kardus.nilaiAwalRp / kardus.stokAwalKg) : 0, 0],
    ...kardus.rows.map((r) => [
      r.tanggal,
      r.supplier,
      r.beliKg,
      r.gilingKg,
      r.stokKg,
      Math.round(r.nilaiRp),
      Math.round(r.avgPerKg),
      r.biayaTerpakai,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(kardusRows), 'Pembelian Kardus');

  // 4. Penjualan Rak Kertas
  const jualRows = [
    ['Tanggal', 'Pembeli', 'Jumlah Tray', 'Harga / Lembar (Rp)', 'Total (Rp)'],
    ...(monthData.penjualan || []).map((j) => [
      j.tanggal,
      j.pembeli,
      Number(j.qty) || 0,
      Number(j.harga) || 0,
      Number(j.total) || 0,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(jualRows), 'Penjualan Rak Kertas');

  // 5. Pembukuan Uang
  let saldo = Number(monthData.saldoAwalKas) || 0;
  const kasSorted = [...(monthData.kas || [])].sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || ''));
  const kasRows = [
    ['Tanggal', 'Kategori', 'Uraian', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Saldo (Rp)'],
    ['Saldo Awal', '-', 'Saldo Awal Bulan', 0, 0, saldo],
    ...kasSorted.map((k) => {
      saldo += (Number(k.pemasukan) || 0) - (Number(k.pengeluaran) || 0);
      return [k.tanggal, k.kategori, k.uraian, Number(k.pemasukan) || 0, Number(k.pengeluaran) || 0, saldo];
    }),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(kasRows), 'Pembukuan Uang');

  const safeName = String(monthData.periodeBulan || 'Export').replace(/\s+/g, '_');
  XLSX.writeFile(wb, `Tray_Telor_CUNG_${safeName}.xlsx`);
}
