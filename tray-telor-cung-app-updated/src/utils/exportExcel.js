import * as XLSX from 'xlsx';
import { formatBulanLabel, formatTanggalLengkap } from './formatters';

function applySheetNumberFormat(ws, colFormats) {
  if (!ws['!ref']) return;
  const range = XLSX.utils.decode_range(ws['!ref']);
  for (let R = range.s.r + 1; R <= range.e.r; ++R) {
    for (const [colIdx, numFmt] of Object.entries(colFormats)) {
      const addr = XLSX.utils.encode_cell({ r: R, c: Number(colIdx) });
      if (ws[addr] && typeof ws[addr].v === 'number') {
        ws[addr].z = numFmt;
      }
    }
  }
}

export function exportAllToExcel({
  selectedMonth,
  produksiRows,
  kardusRows,
  penjualanRows,
  kasRows,
  summary,
}) {
  const wb = XLSX.utils.book_new();

  // 1. Keseluruhan
  const wsKeseluruhan = XLSX.utils.json_to_sheet([
    { Keterangan: 'Periode Laporan', Nilai: formatBulanLabel(selectedMonth) },
    { Keterangan: 'Total Hasil Produksi (Tray)', Nilai: summary.totalProduksiTray },
    { Keterangan: 'Total Giling Kardus (Kg)', Nilai: summary.totalGilingKg },
    { Keterangan: 'Rasio Kardus per Tray (Gram)', Nilai: Number(summary.gramPerTray.toFixed(1)) },
    { Keterangan: 'Total Gaji Karyawan (Rp)', Nilai: Math.round(summary.totalGaji) },
    { Keterangan: 'Total Kardus Masuk (Kg)', Nilai: summary.totalKardusMasukKg },
    { Keterangan: 'Total Biaya Pemakaian Kardus (Rp)', Nilai: Math.round(summary.totalBiayaKardus) },
    { Keterangan: 'Stok Kardus Akhir (Kg)', Nilai: summary.stokKardusAkhirKg },
    { Keterangan: 'Nilai Persediaan Kardus Akhir (Rp)', Nilai: Math.round(summary.nilaiKardusAkhirRp) },
    { Keterangan: 'Total Penjualan Rak Kertas (Tray)', Nilai: summary.totalPenjualanTray },
    { Keterangan: 'Rata-rata Harga Jual per Tray (Rp)', Nilai: Math.round(summary.avgHargaJual) },
    { Keterangan: 'Total Omzet Penjualan (Rp)', Nilai: Math.round(summary.totalOmzet) },
    { Keterangan: 'Total Kas Masuk (Rp)', Nilai: Math.round(summary.totalKasMasuk) },
    { Keterangan: 'Total Kas Keluar (Rp)', Nilai: Math.round(summary.totalKasKeluar) },
    { Keterangan: 'Saldo Kas Akhir (Rp)', Nilai: Math.round(summary.saldoKasAkhir) },
  ]);
  applySheetNumberFormat(wsKeseluruhan, { 1: '#,##0' });
  XLSX.utils.book_append_sheet(wb, wsKeseluruhan, 'Keseluruhan');

  // 2. Produksi
  const wsProduksi = XLSX.utils.json_to_sheet(
    produksiRows.map((r) => ({
      Tanggal: formatTanggalLengkap(r.tanggal),
      'Hasil Tray': Number(r.hasilTray) || 0,
      'Giling Kardus (Kg)': Number(r.gilingKg) || 0,
      'Gram / Tray': r.hasilTray > 0 ? Number(((r.gilingKg * 1000) / r.hasilTray).toFixed(1)) : 0,
      'Gaji Karyawan (Rp)': Number(r.gaji) || 0,
      Catatan: r.catatan || '',
    }))
  );
  applySheetNumberFormat(wsProduksi, { 1: '#,##0', 2: '#,##0', 3: '#,##0.0', 4: '#,##0' });
  XLSX.utils.book_append_sheet(wb, wsProduksi, 'Produksi');

  // 3. Pembelian Kardus
  const wsKardus = XLSX.utils.json_to_sheet(
    kardusRows.map((r) => ({
      Tanggal: formatTanggalLengkap(r.tanggal),
      'Masuk (Kg)': r.masukKg || 0,
      'Keluar / Giling (Kg)': r.keluarKg || 0,
      'Stok Berjalan (Kg)': r.stokBerjalanKg,
      Supplier: r.supplier || '',
      'Total Beli (Rp)': Math.round(r.totalBeliRp || 0),
      'Nilai Persediaan (Rp)': Math.round(r.nilaiPersediaanRp),
      'Harga Rata-rata / Kg (Rp)': Math.round(r.hargaRataRp),
      'Biaya Pemakaian (Rp)': Math.round(r.biayaKeluarRp),
    }))
  );
  applySheetNumberFormat(wsKardus, {
    1: '#,##0',
    2: '#,##0',
    3: '#,##0',
    5: '#,##0',
    6: '#,##0',
    7: '#,##0',
    8: '#,##0',
  });
  XLSX.utils.book_append_sheet(wb, wsKardus, 'Pembelian Kardus');

  // 4. Penjualan Rak Kertas
  const wsPenjualan = XLSX.utils.json_to_sheet(
    penjualanRows.map((r) => ({
      Tanggal: formatTanggalLengkap(r.tanggal),
      Pembeli: r.pembeli || '',
      'Jumlah Tray': Number(r.jumlahTray) || 0,
      'Harga Satuan (Rp)': Number(r.hargaSatuan) || 0,
      'Total (Rp)': (Number(r.jumlahTray) || 0) * (Number(r.hargaSatuan) || 0),
      Catatan: r.catatan || '',
    }))
  );
  applySheetNumberFormat(wsPenjualan, { 2: '#,##0', 3: '#,##0', 4: '#,##0' });
  XLSX.utils.book_append_sheet(wb, wsPenjualan, 'Penjualan Rak Kertas');

  // 5. Pembukuan Uang
  const wsKas = XLSX.utils.json_to_sheet(
    kasRows.map((r) => ({
      Tanggal: formatTanggalLengkap(r.tanggal),
      Keterangan: r.keterangan || '',
      Kategori: r.kategori || '',
      'Uang Masuk (Rp)': r.masuk || 0,
      'Uang Keluar (Rp)': r.keluar || 0,
      'Saldo Berjalan (Rp)': r.saldoBerjalan,
    }))
  );
  applySheetNumberFormat(wsKas, { 3: '#,##0', 4: '#,##0', 5: '#,##0' });
  XLSX.utils.book_append_sheet(wb, wsKas, 'Pembukuan Uang');

  const safePeriod = selectedMonth === 'ALL' ? 'Semua' : selectedMonth;
  XLSX.writeFile(wb, `Tray-Telor-CUNG-${safePeriod}.xlsx`);
}
