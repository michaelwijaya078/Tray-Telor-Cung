import React, { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  formatAngka,
  formatRupiah,
  formatTanggalLengkap,
  getTodayISO,
  getWeekRangeLabel,
} from '../utils/formatters';
import FormattedNumberInput from './FormattedNumberInput';
import { Plus, Trash2, Pencil, X } from 'lucide-react';

export default function ProduksiTab({ rows }) {
  const [editingId, setEditingId] = useState(null);
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [hasilTray, setHasilTray] = useState('');
  const [gilingKg, setGilingKg] = useState('');
  const [gaji, setGaji] = useState('');
  const [catatan, setCatatan] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTanggal(getTodayISO());
    setHasilTray('');
    setGilingKg('');
    setGaji('');
    setCatatan('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tanggal,
        hasilTray: Number(hasilTray) || 0,
        gilingKg: Number(gilingKg) || 0,
        gaji: Number(gaji) || 0,
        catatan: catatan.trim(),
      };
      if (editingId) {
        await updateDoc(doc(db, 'produksi', editingId), payload);
      } else {
        await addDoc(collection(db, 'produksi'), {
          ...payload,
          createdAt: Date.now(),
        });
      }
      resetForm();
    } catch (err) {
      alert('Gagal menyimpan data produksi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setTanggal(row.tanggal || getTodayISO());
    setHasilTray(row.hasilTray ? String(row.hasilTray) : '');
    setGilingKg(row.gilingKg ? String(row.gilingKg) : '');
    setGaji(row.gaji ? String(row.gaji) : '');
    setCatatan(row.catatan || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus baris produksi ini?')) return;
    await deleteDoc(doc(db, 'produksi', id));
  };

  const totalTray = rows.reduce((s, r) => s + (Number(r.hasilTray) || 0), 0);
  const totalGiling = rows.reduce((s, r) => s + (Number(r.gilingKg) || 0), 0);
  const totalGaji = rows.reduce((s, r) => s + (Number(r.gaji) || 0), 0);
  const gramPerTray = totalTray > 0 ? (totalGiling * 1000) / totalTray : 0;

  // Rekap gaji mingguan
  const weeklyMap = {};
  rows.forEach((r) => {
    const wk = getWeekRangeLabel(r.tanggal);
    if (!weeklyMap[wk]) weeklyMap[wk] = { minggu: wk, tray: 0, giling: 0, gaji: 0 };
    weeklyMap[wk].tray += Number(r.hasilTray) || 0;
    weeklyMap[wk].giling += Number(r.gilingKg) || 0;
    weeklyMap[wk].gaji += Number(r.gaji) || 0;
  });
  const weeklyList = Object.values(weeklyMap);

  return (
    <div className="space-y-6">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            {editingId ? 'Edit Data Produksi' : 'Input Produksi Harian'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
            >
              <X className="w-3.5 h-3.5" /> Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Hasil Tray</label>
            <FormattedNumberInput
              placeholder="cth: 3.066"
              value={hasilTray}
              onChange={setHasilTray}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Giling Kardus (Kg)</label>
            <FormattedNumberInput
              allowDecimal
              placeholder="cth: 360"
              value={gilingKg}
              onChange={setGilingKg}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Gaji Karyawan (Rp)</label>
            <FormattedNumberInput
              placeholder="cth: 560.000"
              value={gaji}
              onChange={setGaji}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan (Opsional)</label>
            <input
              type="text"
              placeholder="Keterangan singkat"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Menyimpan...' : editingId ? 'Update Produksi' : 'Simpan Produksi'}
          </button>
        </div>
      </form>

      {/* Tabel Produksi */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-serif-ledger">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">Tanggal</th>
                <th className="px-4 py-3 text-right">Hasil Tray</th>
                <th className="px-4 py-3 text-right">Giling Kardus (Kg)</th>
                <th className="px-4 py-3 text-right">Gram / Tray</th>
                <th className="px-4 py-3 text-right">Gaji Karyawan</th>
                <th className="px-4 py-3 text-left">Catatan</th>
                <th className="px-4 py-3 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-sans text-xs">
                    Belum ada data produksi pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const rasio = r.hasilTray > 0 ? (r.gilingKg * 1000) / r.hasilTray : 0;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 whitespace-nowrap">{formatTanggalLengkap(r.tanggal)}</td>
                      <td className="px-4 py-2.5 text-right">{r.hasilTray ? formatAngka(r.hasilTray) : '-'}</td>
                      <td className="px-4 py-2.5 text-right">{r.gilingKg ? formatAngka(r.gilingKg) : '-'}</td>
                      <td className="px-4 py-2.5 text-right text-slate-500">
                        {rasio > 0 ? formatAngka(rasio, 1) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right">{r.gaji ? formatRupiah(r.gaji) : 'Rp -'}</td>
                      <td className="px-4 py-2.5 text-slate-600 font-sans text-xs">{r.catatan || ''}</td>
                      <td className="px-4 py-2.5 text-center whitespace-nowrap no-print">
                        <button
                          onClick={() => handleEdit(r)}
                          className="p-1.5 text-slate-500 hover:text-blue-600"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="p-1.5 text-slate-500 hover:text-red-600"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-300">
              <tr>
                <td className="px-4 py-3">TOTAL PERIODE</td>
                <td className="px-4 py-3 text-right">{formatAngka(totalTray)}</td>
                <td className="px-4 py-3 text-right">{formatAngka(totalGiling)}</td>
                <td className="px-4 py-3 text-right text-indigo-700">{formatAngka(gramPerTray, 1)} gr</td>
                <td className="px-4 py-3 text-right">{formatRupiah(totalGaji)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Rekap Mingguan */}
      {weeklyList.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Rekap Gaji &amp; Produksi per Minggu
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 text-left">Rentang Minggu</th>
                  <th className="px-4 py-2 text-right">Hasil Tray</th>
                  <th className="px-4 py-2 text-right">Giling (Kg)</th>
                  <th className="px-4 py-2 text-right">Total Gaji Mingguan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {weeklyList.map((w) => (
                  <tr key={w.minggu}>
                    <td className="px-4 py-2 font-medium text-slate-700">{w.minggu}</td>
                    <td className="px-4 py-2 text-right">{formatAngka(w.tray)}</td>
                    <td className="px-4 py-2 text-right">{formatAngka(w.giling)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-slate-900">
                      {formatRupiah(w.gaji)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
