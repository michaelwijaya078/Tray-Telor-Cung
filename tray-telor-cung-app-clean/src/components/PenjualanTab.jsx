import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatDateShort, formatDotInput, formatNum, formatRp, parseDigits, todayISO } from '../utils/formatters';

const DEFAULT_BUYERS = [
  { nama: 'Akong', harga: 650 },
  { nama: 'Adin', harga: 750 },
  { nama: 'Micen', harga: 750 },
  { nama: 'Syahbuddin', harga: 750 },
  { nama: 'Anto', harga: 750 },
  { nama: 'Ramond', harga: 1000 },
  { nama: 'Random', harga: 1000 },
];

export default function PenjualanTab({ monthData, updateMonth }) {
  const [form, setForm] = useState({
    tanggal: todayISO(),
    pembeli: 'Akong',
    qty: '',
    harga: '650',
    masukKas: true,
  });

  const sorted = useMemo(
    () => [...(monthData.penjualan || [])].sort((a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')),
    [monthData.penjualan]
  );

  const totalQty = sorted.reduce((s, j) => s + (Number(j.qty) || 0), 0);
  const totalOmzet = sorted.reduce((s, j) => s + (Number(j.total) || 0), 0);
  const avgHarga = totalQty > 0 ? totalOmzet / totalQty : 0;

  const previewTotal = parseDigits(form.qty) * parseDigits(form.harga);

  function selectBuyer(buyer) {
    setForm((f) => ({
      ...f,
      pembeli: buyer.nama,
      harga: formatDotInput(buyer.harga),
    }));
  }

  function handleAdd(e) {
    e.preventDefault();
    const qty = parseDigits(form.qty);
    const harga = parseDigits(form.harga);
    if (!form.tanggal || !form.pembeli.trim() || qty <= 0 || harga <= 0) return;
    const total = qty * harga;

    const item = {
      id: 'jual-' + Date.now(),
      tanggal: form.tanggal,
      pembeli: form.pembeli.trim(),
      qty,
      harga,
      total,
    };

    updateMonth((prev) => {
      const nextKas = form.masukKas
        ? [
            ...(prev.kas || []),
            {
              id: 'kas-' + Date.now(),
              tanggal: form.tanggal,
              kategori: 'Penjualan Tray',
              uraian: `${item.pembeli} (${formatNum(qty)} lbr)`,
              pemasukan: total,
              pengeluaran: 0,
            },
          ]
        : prev.kas || [];
      return {
        ...prev,
        penjualan: [...(prev.penjualan || []), item],
        kas: nextKas,
      };
    });

    setForm((f) => ({ ...f, qty: '' }));
  }

  function handleDelete(id) {
    if (!window.confirm('Hapus catatan penjualan ini?')) return;
    updateMonth((prev) => ({
      ...prev,
      penjualan: (prev.penjualan || []).filter((j) => j.id !== id),
    }));
  }

  return (
    <div className="space-y-6 tabular-nums">
      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Total Tray Terjual</div>
          <div className="text-2xl font-extrabold text-stone-900 mt-1">{formatNum(totalQty)} lbr</div>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Rata-rata Harga Jual</div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{formatRp(avgHarga)} /lbr</div>
        </div>
        <div className="bg-emerald-900 text-white rounded-3xl p-4">
          <div className="text-xs text-emerald-200">Total Omzet Penjualan</div>
          <div className="text-2xl font-extrabold text-amber-300 mt-1">{formatRp(totalOmzet)}</div>
        </div>
      </div>

      {/* Form Input */}
      <form onSubmit={handleAdd} className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-stone-900">Catat Penjualan Rak Kertas (Cash)</h2>
            <p className="text-xs text-stone-500">Klik nama langganan untuk isi harga otomatis</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_BUYERS.map((b) => (
              <button
                key={b.nama}
                type="button"
                onClick={() => selectBuyer(b)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  form.pembeli === b.nama
                    ? 'bg-emerald-800 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {b.nama} · {formatNum(b.harga)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Nama Pembeli</label>
            <input
              type="text"
              required
              placeholder="Akong / Ramond..."
              value={form.pembeli}
              onChange={(e) => setForm({ ...form, pembeli: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Jumlah Tray (Lembar)</label>
            <input
              type="text"
              inputMode="numeric"
              required
              placeholder="0"
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Harga / Lembar (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              required
              placeholder="650"
              value={form.harga}
              onChange={(e) => setForm({ ...form, harga: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Simpan {previewTotal > 0 ? `(${formatRp(previewTotal)})` : ''}
            </button>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
          <input
            type="checkbox"
            checked={form.masukKas}
            onChange={(e) => setForm({ ...form, masukKas: e.target.checked })}
            className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
          />
          Otomatis catat pemasukan ke Pembukuan Uang (Kas)
        </label>
      </form>

      {/* Tabel Penjualan */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Tanggal</th>
                <th className="text-left px-4 py-3 font-semibold">Pembeli</th>
                <th className="text-right px-4 py-3 font-semibold">Jumlah Tray</th>
                <th className="text-right px-4 py-3 font-semibold">Harga / Lembar</th>
                <th className="text-right px-4 py-3 font-semibold">Total</th>
                <th className="w-10 px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-stone-400">
                    Belum ada catatan penjualan bulan ini.
                  </td>
                </tr>
              ) : (
                sorted.map((j) => (
                  <tr key={j.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-2.5 text-xs font-semibold text-stone-800 whitespace-nowrap">
                      {formatDateShort(j.tanggal)}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-stone-900">{j.pembeli}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatNum(j.qty)}</td>
                    <td className="px-4 py-2.5 text-right text-stone-600">{formatRp(j.harga)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-800">{formatRp(j.total)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(j.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
