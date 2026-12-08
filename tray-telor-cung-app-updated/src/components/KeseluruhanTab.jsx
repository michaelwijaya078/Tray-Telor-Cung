import React, { useState, useEffect } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { formatRupiah, formatAngka, formatBulanLabel } from '../utils/formatters';
import FormattedNumberInput from './FormattedNumberInput';
import { Settings, Save, Package, Factory, ShoppingBag, Wallet, TrendingUp } from 'lucide-react';

export default function KeseluruhanTab({
  selectedMonth,
  summary,
  penjualanRows,
  kasRows,
  saldoAwal,
}) {
  const [showSaldoForm, setShowSaldoForm] = useState(false);
  const [saldoKasAwalRp, setSaldoKasAwalRp] = useState('');
  const [stokKardusAwalKg, setStokKardusAwalKg] = useState('');
  const [nilaiKardusAwalRp, setNilaiKardusAwalRp] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSaldoKasAwalRp(saldoAwal?.saldoKasAwalRp ? String(saldoAwal.saldoKasAwalRp) : '');
    setStokKardusAwalKg(saldoAwal?.stokKardusAwalKg ? String(saldoAwal.stokKardusAwalKg) : '');
    setNilaiKardusAwalRp(saldoAwal?.nilaiKardusAwalRp ? String(saldoAwal.nilaiKardusAwalRp) : '');
  }, [saldoAwal]);

  const handleSaveSaldoAwal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'saldoAwal'), {
        saldoKasAwalRp: Number(saldoKasAwalRp) || 0,
        stokKardusAwalKg: Number(stokKardusAwalKg) || 0,
        nilaiKardusAwalRp: Number(nilaiKardusAwalRp) || 0,
        updatedAt: Date.now(),
      });
      setShowSaldoForm(false);
    } catch (err) {
      alert('Gagal menyimpan saldo awal: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Rekap pembeli
  const pembeliMap = {};
  penjualanRows.forEach((r) => {
    const nama = (r.pembeli || 'Lainnya').trim();
    if (!pembeliMap[nama]) pembeliMap[nama] = { nama, tray: 0, omzet: 0 };
    const qty = Number(r.jumlahTray) || 0;
    const total = qty * (Number(r.hargaSatuan) || 0);
    pembeliMap[nama].tray += qty;
    pembeliMap[nama].omzet += total;
  });
  const topPembeli = Object.values(pembeliMap).sort((a, b) => b.omzet - a.omzet);

  // Rekap kas keluar per kategori
  const kategoriMap = {};
  kasRows.forEach((r) => {
    if (r.keluar > 0) {
      const kat = r.kategori || 'Lainnya';
      kategoriMap[kat] = (kategoriMap[kat] || 0) + r.keluar;
    }
  });
  const kategoriKeluar = Object.entries(kategoriMap)
    .map(([kategori, total]) => ({ kategori, total }))
    .sort((a, b) => b.total - a.total);

  const estimasiMargin = summary.totalOmzet - summary.totalGaji - summary.totalBiayaKardus;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Ringkasan Keseluruhan — {formatBulanLabel(selectedMonth)}
          </h2>
          <p className="text-xs text-slate-500">
            Semua angka dihitung otomatis dari tab Produksi, Pembelian Kardus, Penjualan, dan Pembukuan Uang.
          </p>
        </div>
        <button
          onClick={() => setShowSaldoForm(!showSaldoForm)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 transition"
        >
          <Settings className="w-4 h-4" />
          Atur Saldo Awal (Transisi Excel)
        </button>
      </div>

      {showSaldoForm && (
        <form
          onSubmit={handleSaveSaldoAwal}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-bold text-amber-950">Pengaturan Saldo Awal</h3>
            <p className="text-xs text-amber-800 mt-0.5">
              Isi saldo terakhir dari Excel kamu sebelum mulai mencatat di aplikasi ini agar stok kardus &amp; saldo uang langsung menyambung.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Saldo Kas Awal (Rp)
              </label>
              <FormattedNumberInput
                allowNegative
                placeholder="cth: 3.266.000"
                value={saldoKasAwalRp}
                onChange={setSaldoKasAwalRp}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stok Kardus Awal (Kg)
              </label>
              <FormattedNumberInput
                allowDecimal
                placeholder="cth: 11.290"
                value={stokKardusAwalKg}
                onChange={setStokKardusAwalKg}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nilai Persediaan Kardus Awal (Rp)
              </label>
              <FormattedNumberInput
                placeholder="cth: 20.696.970"
                value={nilaiKardusAwalRp}
                onChange={setNilaiKardusAwalRp}
                className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSaldoForm(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan Saldo Awal'}
            </button>
          </div>
        </form>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Produksi Tray</span>
            <Factory className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">{formatAngka(summary.totalProduksiTray)}</div>
          <div className="text-xs text-slate-500 mt-1">
            Giling {formatAngka(summary.totalGilingKg)} kg ({formatAngka(summary.gramPerTray, 1)} gr/tray)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Omzet Penjualan</span>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-700">{formatRupiah(summary.totalOmzet)}</div>
          <div className="text-xs text-slate-500 mt-1">
            {formatAngka(summary.totalPenjualanTray)} tray (rata² {formatRupiah(summary.avgHargaJual)})
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Stok Kardus Akhir</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{formatAngka(summary.stokKardusAkhirKg)} kg</div>
          <div className="text-xs text-slate-500 mt-1">
            Nilai {formatRupiah(summary.nilaiKardusAkhirRp)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Saldo Kas Akhir</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className={`text-xl font-bold ${summary.saldoKasAkhir >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
            {formatRupiah(summary.saldoKasAkhir)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Masuk {formatRupiah(summary.totalKasMasuk)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Margin Produksi*</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className={`text-xl font-bold ${estimasiMargin >= 0 ? 'text-slate-900' : 'text-red-600'}`}>
            {formatRupiah(estimasiMargin)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Omzet - Gaji - Kardus
          </div>
        </div>
      </div>

      {/* Breakdown tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-800">Rekap Penjualan per Pembeli</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 text-left">Pembeli</th>
                  <th className="px-4 py-2.5 text-right">Jumlah Tray</th>
                  <th className="px-4 py-2.5 text-right">Total (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topPembeli.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-slate-400 text-xs">
                      Belum ada data penjualan pada periode ini.
                    </td>
                  </tr>
                ) : (
                  topPembeli.map((p) => (
                    <tr key={p.nama} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-800">{p.nama}</td>
                      <td className="px-4 py-2.5 text-right">{formatAngka(p.tray)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                        {formatRupiah(p.omzet)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-bold text-slate-800">Rekap Pengeluaran Kas per Kategori</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 text-left">Kategori</th>
                  <th className="px-4 py-2.5 text-right">Total Keluar (Rp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kategoriKeluar.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-slate-400 text-xs">
                      Belum ada pengeluaran kas pada periode ini.
                    </td>
                  </tr>
                ) : (
                  kategoriKeluar.map((k) => (
                    <tr key={k.kategori} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-800">{k.kategori}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-red-600">
                        {formatRupiah(k.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
