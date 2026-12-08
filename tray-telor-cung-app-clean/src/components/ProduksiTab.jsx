import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatDateShort, formatDotInput, formatNum, formatRp, parseDigits, todayISO } from '../utils/formatters';

function getWeekNumber(iso) {
  const day = Number(String(iso || '').split('-')[2]) || 1;
  return Math.min(5, Math.ceil(day / 7));
}

export default function ProduksiTab({ monthData, updateMonth }) {
  const [form, setForm] = useState({
    tanggal: todayISO(),
    hasilTray: '',
    gilingKg: '',
    gaji: '',
    catatan: '',
  });

  const sorted = useMemo(
    () => [...(monthData.produksi || [])].sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')),
    [monthData.produksi]
  );

  const totalTray = sorted.reduce((s, p) => s + (Number(p.hasilTray) || 0), 0);
  const totalGiling = sorted.reduce((s, p) => s + (Number(p.gilingKg) || 0), 0);
  const totalGaji = sorted.reduce((s, p) => s + (Number(p.gaji) || 0), 0);
  const avgGram = totalTray > 0 ? (totalGiling * 1000) / totalTray : 0;

  const weeklySummary = useMemo(() => {
    const map = {};
    sorted.forEach((p) => {
      const w = getWeekNumber(p.tanggal);
      if (!map[w]) map[w] = { week: w, tray: 0, kg: 0, gaji: 0 };
      map[w].tray += Number(p.hasilTray) || 0;
      map[w].kg += Number(p.gilingKg) || 0;
      map[w].gaji += Number(p.gaji) || 0;
    });
    return Object.values(map).sort((a, b) => a.week - b.week);
  }, [sorted]);

  function handleAdd(e) {
    e.preventDefault();
    const tray = parseDigits(form.hasilTray);
    const kg = Number(String(form.gilingKg).replace(',', '.')) || 0;
    const gaji = parseDigits(form.gaji);
    if (!form.tanggal || (tray === 0 && kg === 0 && gaji === 0)) return;

    const item = {
      id: 'prod-' + Date.now(),
      tanggal: form.tanggal,
      hasilTray: tray,
      gilingKg: kg,
      gaji,
      catatan: form.catatan.trim(),
    };
    updateMonth((prev) => ({ ...prev, produksi: [...(prev.produksi || []), item] }));
    setForm((f) => ({ ...f, hasilTray: '', gilingKg: '', gaji: '', catatan: '' }));
  }

  function handleDelete(id) {
    if (!window.confirm('Hapus catatan produksi ini?')) return;
    updateMonth((prev) => ({
      ...prev,
      produksi: (prev.produksi || []).filter((p) => p.id !== id),
    }));
  }

  return (
    <div className="space-y-6 tabular-nums">
      {/* Ringkasan Atas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Total Hasil Tray</div>
          <div className="text-xl font-extrabold text-stone-900 mt-1">{formatNum(totalTray)} lbr</div>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Total Giling Kardus</div>
          <div className="text-xl font-extrabold text-amber-700 mt-1">{formatNum(totalGiling)} kg</div>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Rata-rata Gram / Tray</div>
          <div className="text-xl font-extrabold text-emerald-800 mt-1">{formatNum(avgGram, 1)} gr</div>
        </div>
        <div className="bg-emerald-900 text-white rounded-3xl p-4">
          <div className="text-xs text-emerald-200">Total Gaji Karyawan</div>
          <div className="text-xl font-extrabold text-amber-300 mt-1">{formatRp(totalGaji)}</div>
        </div>
      </div>

      {/* Form Input Produksi */}
      <form onSubmit={handleAdd} className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-stone-900">Catat Produksi Harian</h2>
          <p className="text-xs text-stone-500">Giling Kardus (Kg) otomatis memotong stok di tab Pembelian Kardus</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Hasil Tray (Lembar)</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={form.hasilTray}
              onChange={(e) => setForm({ ...form, hasilTray: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Giling Kardus (Kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="0"
              value={form.gilingKg}
              onChange={(e) => setForm({ ...form, gilingKg: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Gaji Karyawan (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="0"
              value={form.gaji}
              onChange={(e) => setForm({ ...form, gaji: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Catatan (Opsional)</label>
            <input
              type="text"
              placeholder="Keterangan..."
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Simpan
            </button>
          </div>
        </div>
      </form>

      {/* Rekap Mingguan */}
      {weeklySummary.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {weeklySummary.map((w) => (
            <div key={w.week} className="bg-white rounded-2xl border border-stone-200/80 p-3.5">
              <div className="text-[11px] font-bold uppercase text-emerald-800">Minggu {w.week}</div>
              <div className="text-sm font-extrabold text-stone-900 mt-1">{formatNum(w.tray)} tray</div>
              <div className="text-[11px] text-stone-500">Giling: {formatNum(w.kg)} kg</div>
              <div className="text-xs font-bold text-amber-700 mt-1">Gaji: {formatRp(w.gaji)}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tabel Produksi */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Tanggal</th>
                <th className="text-right px-4 py-3 font-semibold">Hasil Tray</th>
                <th className="text-right px-4 py-3 font-semibold">Giling Kardus (Kg)</th>
                <th className="text-right px-4 py-3 font-semibold">Gr / Tray</th>
                <th className="text-right px-4 py-3 font-semibold">Gaji Karyawan</th>
                <th className="text-left px-4 py-3 font-semibold">Catatan</th>
                <th className="w-10 px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-stone-400">
                    Belum ada catatan produksi bulan ini.
                  </td>
                </tr>
              ) : (
                sorted.map((p) => {
                  const gr = p.hasilTray > 0 ? (p.gilingKg * 1000) / p.hasilTray : 0;
                  return (
                    <tr key={p.id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-2.5 text-xs font-semibold text-stone-800 whitespace-nowrap">
                        {formatDateShort(p.tanggal)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-stone-900">
                        {p.hasilTray > 0 ? formatNum(p.hasilTray) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-amber-700">
                        {p.gilingKg > 0 ? `${formatNum(p.gilingKg)} kg` : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-stone-600">
                        {gr > 0 ? formatNum(gr, 1) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-800">
                        {p.gaji > 0 ? formatRp(p.gaji) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-stone-500">{p.catatan || '-'}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
