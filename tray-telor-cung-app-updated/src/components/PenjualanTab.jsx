import React, { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { formatAngka, formatRupiah, formatTanggalLengkap, getTodayISO } from '../utils/formatters';
import FormattedNumberInput from './FormattedNumberInput';
import { Plus, Trash2, Pencil, X, Search } from 'lucide-react';

const PRESET_HARGA = [650, 750, 1000];

export default function PenjualanTab({ rows }) {
  const [editingId, setEditingId] = useState(null);
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [pembeli, setPembeli] = useState('');
  const [jumlahTray, setJumlahTray] = useState('');
  const [hargaSatuan, setHargaSatuan] = useState('650');
  const [catatan, setCatatan] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTanggal(getTodayISO());
    setPembeli('');
    setJumlahTray('');
    setHargaSatuan('650');
    setCatatan('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tanggal,
        pembeli: pembeli.trim(),
        jumlahTray: Number(jumlahTray) || 0,
        hargaSatuan: Number(hargaSatuan) || 0,
        catatan: catatan.trim(),
      };
      if (editingId) {
        await updateDoc(doc(db, 'penjualan', editingId), payload);
      } else {
        await addDoc(collection(db, 'penjualan'), {
          ...payload,
          createdAt: Date.now(),
        });
      }
      resetForm();
    } catch (err) {
      alert('Gagal menyimpan penjualan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (r) => {
    setEditingId(r.id);
    setTanggal(r.tanggal || getTodayISO());
    setPembeli(r.pembeli || '');
    setJumlahTray(String(r.jumlahTray || ''));
    setHargaSatuan(String(r.hargaSatuan || ''));
    setCatatan(r.catatan || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus transaksi penjualan ini?')) return;
    await deleteDoc(doc(db, 'penjualan', id));
  };

  const filtered = rows.filter((r) =>
    (r.pembeli || '').toLowerCase().includes(search.trim().toLowerCase())
  );

  const totalTray = filtered.reduce((s, r) => s + (Number(r.jumlahTray) || 0), 0);
  const totalOmzet = filtered.reduce(
    (s, r) => s + (Number(r.jumlahTray) || 0) * (Number(r.hargaSatuan) || 0),
    0
  );
  const avgHarga = totalTray > 0 ? totalOmzet / totalTray : 0;
  const previewSubtotal = (Number(jumlahTray) || 0) * (Number(hargaSatuan) || 0);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            {editingId ? 'Edit Penjualan Rak Kertas' : 'Input Penjualan Rak Kertas'}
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
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nama Pembeli</label>
            <input
              type="text"
              required
              list="pembeli-list"
              placeholder="cth: Akong, Ramond, Adin"
              value={pembeli}
              onChange={(e) => setPembeli(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <datalist id="pembeli-list">
              <option value="Akong" />
              <option value="Ramond" />
              <option value="Adin" />
              <option value="Random" />
              <option value="Micen" />
              <option value="Syahbuddin" />
              <option value="Anto" />
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah Tray</label>
            <FormattedNumberInput
              required
              placeholder="cth: 1.150"
              value={jumlahTray}
              onChange={setJumlahTray}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Harga Satuan (Rp)</label>
            <FormattedNumberInput
              required
              placeholder="cth: 650"
              value={hargaSatuan}
              onChange={setHargaSatuan}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <div className="flex gap-1.5 mt-1.5">
              {PRESET_HARGA.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHargaSatuan(String(h))}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                >
                  {formatRupiah(h)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan (Opsional)</label>
            <input
              type="text"
              placeholder="Lunas / Bon"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Subtotal:{' '}
            <span className="font-bold text-slate-900 text-sm">{formatRupiah(previewSubtotal)}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Menyimpan...' : editingId ? 'Update Penjualan' : 'Simpan Penjualan'}
          </button>
        </div>
      </form>

      {/* Filter Cari Pembeli */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pembeli..."
            className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <div className="text-xs text-slate-500">
          Menampilkan <strong>{formatAngka(filtered.length)}</strong> transaksi
        </div>
      </div>

      {/* Tabel */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-serif-ledger">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-300">
              <tr>
                <th className="px-4 py-3 text-left">Tanggal</th>
                <th className="px-4 py-3 text-left">Pembeli</th>
                <th className="px-4 py-3 text-right">Jumlah Tray</th>
                <th className="px-4 py-3 text-right">Harga Satuan</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-left">Catatan</th>
                <th className="px-4 py-3 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 font-sans text-xs">
                    Belum ada data penjualan pada periode ini.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const sub = (Number(r.jumlahTray) || 0) * (Number(r.hargaSatuan) || 0);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 whitespace-nowrap">{formatTanggalLengkap(r.tanggal)}</td>
                      <td className="px-4 py-2.5 font-semibold">{r.pembeli}</td>
                      <td className="px-4 py-2.5 text-right">{formatAngka(r.jumlahTray)}</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(r.hargaSatuan)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatRupiah(sub)}</td>
                      <td className="px-4 py-2.5 font-sans text-xs text-slate-500">{r.catatan || ''}</td>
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
            <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-300 text-red-600">
              <tr>
                <td colSpan={2} className="px-4 py-3 text-slate-900">TOTAL PENJUALAN</td>
                <td className="px-4 py-3 text-right">{formatAngka(totalTray)}</td>
                <td className="px-4 py-3 text-right text-slate-700">{formatRupiah(avgHarga)}</td>
                <td className="px-4 py-3 text-right">{formatRupiah(totalOmzet)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
