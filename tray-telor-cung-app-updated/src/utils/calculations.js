export function sortChronological(list) {
  return [...list].sort((a, b) => {
    const da = a.tanggal || '';
    const db = b.tanggal || '';
    if (da !== db) return da.localeCompare(db);
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
}

export function computeKardusLedger(kardusList, saldoAwal) {
  const sorted = sortChronological(kardusList);
  let stokKg = Number(saldoAwal?.stokKardusAwalKg) || 0;
  let nilaiRp = Number(saldoAwal?.nilaiKardusAwalRp) || 0;

  return sorted.map((item) => {
    const masukKg = Number(item.masukKg) || 0;
    const keluarKg = Number(item.keluarKg) || 0;
    const totalBeliRp = Number(item.totalBeliRp) || 0;

    let biayaKeluarRp = 0;

    if (masukKg > 0) {
      stokKg += masukKg;
      nilaiRp += totalBeliRp;
    }

    const avgBeforeOut = stokKg > 0 ? nilaiRp / stokKg : 0;

    if (keluarKg > 0) {
      biayaKeluarRp = keluarKg * avgBeforeOut;
      stokKg -= keluarKg;
      nilaiRp -= biayaKeluarRp;
      if (stokKg <= 0) {
        stokKg = 0;
        nilaiRp = 0;
      }
    }

    const hargaRataRp = stokKg > 0 ? nilaiRp / stokKg : avgBeforeOut;

    return {
      ...item,
      masukKg,
      keluarKg,
      totalBeliRp,
      stokBerjalanKg: stokKg,
      nilaiPersediaanRp: nilaiRp,
      hargaRataRp,
      biayaKeluarRp,
    };
  });
}

export function computeKasLedger(kasList, saldoAwal) {
  const sorted = sortChronological(kasList);
  let saldo = Number(saldoAwal?.saldoKasAwalRp) || 0;

  return sorted.map((item) => {
    const masuk = Number(item.masuk) || 0;
    const keluar = Number(item.keluar) || 0;
    saldo = saldo + masuk - keluar;
    return {
      ...item,
      masuk,
      keluar,
      saldoBerjalan: saldo,
    };
  });
}

export function filterByMonth(list, selectedMonth) {
  if (!selectedMonth || selectedMonth === 'ALL') return list;
  return list.filter((item) => (item.tanggal || '').startsWith(selectedMonth));
}
