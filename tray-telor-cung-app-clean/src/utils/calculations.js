export function computeKardusLedger(monthData) {
  const stokAwalKg = Number(monthData?.stokAwalKardusKg) || 0;
  const nilaiAwalRp = Number(monthData?.nilaiAwalKardusRp) || 0;

  const events = [];

  (monthData?.pembelianKardus || []).forEach((b) => {
    events.push({
      id: b.id,
      type: 'beli',
      tanggal: b.tanggal || '',
      supplier: b.supplier || '-',
      beliKg: Number(b.kg) || 0,
      gilingKg: 0,
      totalBeliRp: Number(b.totalRp) || 0,
      order: 1,
    });
  });

  (monthData?.produksi || []).forEach((p) => {
    const gilingKg = Number(p.gilingKg) || 0;
    if (gilingKg > 0) {
      events.push({
        id: 'giling-' + p.id,
        sourceProduksiId: p.id,
        type: 'giling',
        tanggal: p.tanggal || '',
        supplier: 'Giling Produksi',
        beliKg: 0,
        gilingKg,
        totalBeliRp: 0,
        order: 2,
      });
    }
  });

  events.sort((a, b) => {
    const cmp = a.tanggal.localeCompare(b.tanggal);
    if (cmp !== 0) return cmp;
    if (a.order !== b.order) return a.order - b.order;
    return String(a.id).localeCompare(String(b.id));
  });

  let stokKg = stokAwalKg;
  let nilaiRp = nilaiAwalRp;
  let totalBeliKg = 0;
  let totalBeliRp = 0;
  let totalGilingKg = 0;
  let totalBiayaKardusTerpakai = 0;

  const rows = events.map((ev) => {
    let biayaTerpakai = 0;
    if (ev.type === 'beli') {
      stokKg += ev.beliKg;
      nilaiRp += ev.totalBeliRp;
      totalBeliKg += ev.beliKg;
      totalBeliRp += ev.totalBeliRp;
    } else {
      const avgBefore = stokKg > 0 ? nilaiRp / stokKg : 0;
      biayaTerpakai = Math.round(ev.gilingKg * avgBefore);
      stokKg = Math.max(0, stokKg - ev.gilingKg);
      nilaiRp = Math.max(0, nilaiRp - biayaTerpakai);
      totalGilingKg += ev.gilingKg;
      totalBiayaKardusTerpakai += biayaTerpakai;
    }
    const avgPerKg = stokKg > 0 ? nilaiRp / stokKg : 0;
    return {
      ...ev,
      stokKg,
      nilaiRp,
      avgPerKg,
      biayaTerpakai,
    };
  });

  const avgAkhirPerKg = stokKg > 0 ? nilaiRp / stokKg : 0;

  return {
    rows,
    stokAwalKg,
    nilaiAwalRp,
    totalBeliKg,
    totalBeliRp,
    totalGilingKg,
    totalBiayaKardusTerpakai,
    stokAkhirKg: stokKg,
    nilaiAkhirRp: nilaiRp,
    avgAkhirPerKg,
  };
}

export function computeMonthMetrics(monthData) {
  const produksi = monthData?.produksi || [];
  const penjualan = monthData?.penjualan || [];
  const kas = monthData?.kas || [];

  const totalTray = produksi.reduce((s, p) => s + (Number(p.hasilTray) || 0), 0);
  const totalGilingKg = produksi.reduce((s, p) => s + (Number(p.gilingKg) || 0), 0);
  const totalGajiProduksi = produksi.reduce((s, p) => s + (Number(p.gaji) || 0), 0);
  const gramPerTray = totalTray > 0 ? (totalGilingKg * 1000) / totalTray : 0;

  const kardus = computeKardusLedger(monthData);

  const totalJualTray = penjualan.reduce((s, j) => s + (Number(j.qty) || 0), 0);
  const totalOmzet = penjualan.reduce((s, j) => s + (Number(j.total) || 0), 0);
  const avgHargaJual = totalJualTray > 0 ? totalOmzet / totalJualTray : 0;

  const kasKeluarByKat = {};
  let totalKasMasuk = 0;
  let totalKasKeluar = 0;
  kas.forEach((k) => {
    const masuk = Number(k.pemasukan) || 0;
    const keluar = Number(k.pengeluaran) || 0;
    totalKasMasuk += masuk;
    totalKasKeluar += keluar;
    if (keluar > 0) {
      const kat = k.kategori || 'Lain-Lain';
      kasKeluarByKat[kat] = (kasKeluarByKat[kat] || 0) + keluar;
    }
  });

  // Biaya operasional dari Kas (di luar pembelian kardus mentah karena kardus dihitung berdasarkan pemakaian giling)
  const biayaGajiKas = kasKeluarByKat['Gaji'] || 0;
  const biayaGajiEfektif = Math.max(totalGajiProduksi, biayaGajiKas);
  const biayaSolar = kasKeluarByKat['Solar'] || 0;
  const biayaPLN = kasKeluarByKat['PLN'] || 0;
  const biayaMakan = kasKeluarByKat['Makan'] || 0;
  const biayaMesin = kasKeluarByKat['Perawatan Mesin'] || 0;
  const biayaLain = Object.entries(kasKeluarByKat)
    .filter(([kat]) => !['Kardus', 'Gaji', 'Solar', 'PLN', 'Makan', 'Perawatan Mesin'].includes(kat))
    .reduce((s, [, v]) => s + v, 0);

  const totalBiayaProduksi =
    kardus.totalBiayaKardusTerpakai +
    biayaGajiEfektif +
    biayaSolar +
    biayaPLN +
    biayaMakan +
    biayaMesin +
    biayaLain;

  const hppPerTray = totalTray > 0 ? totalBiayaProduksi / totalTray : 0;
  const labaBersih = totalOmzet - totalBiayaProduksi;
  const saldoAkhirKas = (Number(monthData?.saldoAwalKas) || 0) + totalKasMasuk - totalKasKeluar;

  return {
    totalTray,
    totalGilingKg,
    gramPerTray,
    kardus,
    totalJualTray,
    totalOmzet,
    avgHargaJual,
    biayaKardusTerpakai: kardus.totalBiayaKardusTerpakai,
    biayaGajiEfektif,
    biayaSolar,
    biayaPLN,
    biayaMakan,
    biayaMesin,
    biayaLain,
    totalBiayaProduksi,
    hppPerTray,
    labaBersih,
    totalKasMasuk,
    totalKasKeluar,
    saldoAkhirKas,
  };
}
