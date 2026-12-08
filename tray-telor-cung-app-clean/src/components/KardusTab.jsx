import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { computeKardusLedger } from '../utils/calculations';
import { formatDateShort, formatDotInput, formatNum, formatRp, parseDigits, todayISO } from '../utils/formatters';

const SUPPLIER_PRESETS = ['Biksu', 'Ko Apie', 'Pengepul Lokal'];

export default function KardusTab({ monthData, updateMonth }) {
  const [form, setForm] = useState({
    tanggal: todayISO(),
    supplier: 'Biksu',
    kg: '',
    totalRp: '',
    masukKas: true,
  });

  const ledger = useMemo(() => computeKardusLedger(monthData), [monthData]);

  function handleAdd(e) {
    e.preventDefault();
    const kg = Number(String(form.kg).replace(',', '.')) || 0;
    const totalRp = parseDigits(form.totalRp);
    if (!form.tanggal || kg <= 0 || totalRp <= 0) return;

    const id = 'kds-' + Date.now();
    const item = {
      id,
      tanggal: form.tanggal,
      supplier: form.supplier.trim() || 'Supplier',
      kg,
      totalRp,
    };

    updateMonth((prev) => {
      const nextKas = form.masukKas
        ? [
            ...(prev.kas || []),
            {
              id: 'kas-' + Date.now(),
              tanggal: form.tanggal,
              kategori: 'Kardus',
              uraian: `Kardus (${item.supplier} · ${formatNum(kg)} kg)`,
              pemasukan: 0,
              pengeluaran: totalRp,
            },
          ]
        : prev.kas || [];
      return {
        ...prev,
        pembelianKardus: [...(prev.pembelianKardus || []), item],
        kas: nextKas,
      };
    });

    setForm((f) => ({ ...f, kg: '', totalRp: '' }));
  }

  function handleDeleteBeli(id) {
    if (!window.confirm('Hapus catatan pembelian kardus ini?')) return;
    updateMonth((prev) => ({
      ...prev,
      pembelianKardus: (prev.pembelianKardus || []).filter((b) => b.id !== id),
    }));
  }

  return (
    <div className="space-y-6 tabular-nums">
      {/* Saldo Awal & Ringkasan Stok */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4 space-y-2">
          <div className="text-xs font-medium text-stone-500">Stok Awal Bulan (Edit)</div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-stone-400">Berat (Kg)</label>
              <input
                type="number"
                value={monthData.stokAwalKardusKg || 0}
                onChange={(e) =>
                  updateMonth((prev) => ({ ...prev, stokAwalKardusKg: Number(e.target.value) || 0 }))
                }
                className="w-full mt-0.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] text-stone-400">Nilai (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                value={formatDotInput(monthData.nilaiAwalKardusRp || 0)}
                onChange={(e) =>
                  updateMonth((prev) => ({ ...prev, nilaiAwalKardusRp: parseDigits(e.target.value) }))
                }
                className="w-full mt-0.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Stok Akhir Kardus</div>
          <div className="text-xl font-extrabold text-stone-900 mt-1">{formatNum(ledger.stokAkhirKg)} kg</div>
          <div className="text-[11px] text-stone-400 mt-0.5">Nilai: {formatRp(ledger.nilaiAkhirRp)}</div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Harga Rata-rata (Moving Avg)</div>
          <div className="text-xl font-extrabold text-amber-700 mt-1">{formatRp(ledger.avgAkhirPerKg)} /kg</div>
          <div className="text-[11px] text-stone-400 mt-0.5">Beli bulan ini: {formatNum(ledger.totalBeliKg)} kg</div>
        </div>

        <div className="bg-emerald-900 text-white rounded-3xl p-4">
          <div className="text-xs text-emerald-200">Biaya Kardus Terpakai</div>
          <div className="text-xl font-extrabold text-amber-300 mt-1">{formatRp(ledger.totalBiayaKardusTerpakai)}</div>
          <div className="text-[11px] text-emerald-200 mt-0.5">Giling: {formatNum(ledger.totalGilingKg)} kg</div>
        </div>
      </div>

      {/* Form Beli Kardus */}
      <form onSubmit={handleAdd} className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-stone-900">Catat Pembelian Kardus Masuk</h2>
          <div className="flex flex-wrap gap-1.5">
            {SUPPLIER_PRESETS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setForm((f) => ({ ...f, supplier: s }))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  form.supplier === s
                    ? 'bg-emerald-800 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {s}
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
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Supplier</label>
            <input
              type="text"
              required
              placeholder="Biksu / Ko Apie..."
              value={form.supplier}
              onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Berat Masuk (Kg)</label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              required
              placeholder="0"
              value={form.kg}
              onChange={(e) => setForm({ ...form, kg: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Total Harga Beli (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              required
              placeholder="0"
              value={form.totalRp}
              onChange={(e) => setForm({ ...form, totalRp: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Tambah Beli
            </button>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-stone-600 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.masukKas}
            onChange={(e) => setForm({ ...form, masukKas: e.target.checked })}
            className="rounded border-stone-300 text-emerald-700 focus:ring-emerald-700"
          />
          Otomatis catat pengeluaran ke Pembukuan Uang (Kas)
        </label>
      </form>

      {/* Tabel Mutasi Stok & Moving Average */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Tanggal</th>
                <th className="text-left px-4 py-3 font-semibold">Keterangan / Supplier</th>
                <th className="text-right px-4 py-3 font-semibold">Beli (Kg)</th>
                <th className="text-right px-4 py-3 font-semibold">Giling (Kg)</th>
                <th className="text-right px-4 py-3 font-semibold">Stok (Kg)</th>
                <th className="text-right px-4 py-3 font-semibold">Nilai Stok</th>
                <th className="text-right px-4 py-3 font-semibold">Rata²/Kg</th>
                <th className="text-right px-4 py-3 font-semibold">Biaya Terpakai</th>
                <th className="w-10 px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {ledger.rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-xs text-stone-400">
                    Belum ada mutasi pembelian atau giling kardus bulan ini.
                  </td>
                </tr>
              ) : (
                ledger.rows.map((r) => (
                  <tr key={r.id} className={r.type === 'giling' ? 'bg-amber-50/40' : 'hover:bg-stone-50/70'}>
                    <td className="px-4 py-2.5 text-xs font-semibold text-stone-800 whitespace-nowrap">
                      {formatDateShort(r.tanggal)}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      <span
                        className={`px-2 py-0.5 rounded-md ${
                          r.type === 'beli'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-100/80 text-amber-900'
                        }`}
                      >
                        {r.supplier}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                      {r.beliKg > 0 ? `+${formatNum(r.beliKg)}` : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-rose-600">
                      {r.gilingKg > 0 ? `-${formatNum(r.gilingKg)}` : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-stone-900">{formatNum(r.stokKg)}</td>
                    <td className="px-4 py-2.5 text-right text-stone-700">{formatRp(r.nilaiRp)}</td>
                    <td className="px-4 py-2.5 text-right text-xs font-semibold text-stone-600">
                      {formatRp(r.avgPerKg)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-amber-800">
                      {r.biayaTerpakai > 0 ? formatRp(r.biayaTerpakai) : '-'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {r.type === 'beli' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBeli(r.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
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
