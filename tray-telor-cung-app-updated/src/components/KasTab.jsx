import React, { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { formatRupiah, formatTanggalLengkap, getTodayISO } from '../utils/formatters';
import FormattedNumberInput from './FormattedNumberInput';
import { Plus, Trash2, Pencil, X } from 'lucide-react';

const KATEGORI_OPTIONS = [
  { value: 'Penjualan / Masuk', rowClass: 'bg-white text-orange-600' },
  { value: 'Kardus', rowClass: 'bg-orange-100/80 text-slate-900' },
  { value: 'Gaji / Karyawan', rowClass: 'bg-sky-100/90 text-slate-900' },
  { value: 'Solar / BBM', rowClass: 'bg-sky-200/80 text-slate-900' },
  { value: 'PLN / Listrik', rowClass: 'bg-yellow-100/90 text-amber-900' },
  { value: 'Makan / Konsumsi', rowClass: 'bg-fuchsia-100/80 text-slate-900' },
  { value: 'Lainnya', rowClass: 'bg-slate-50 text-slate-800' },
];

function getRowColorClass(kategori, masuk) {
  const found = KATEGORI_OPTIONS.find((k) => k.value === kategori);
  if (found) return found.rowClass;
  return masuk > 0 ? 'bg-white text-orange-600' : 'bg-white text-slate-900';
}

export default function KasTab({ rows }) {
  const [editingId, setEditingId] = useState(null);
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [jenis, setJenis] = useState('masuk'); // 'masuk' | 'keluar'
  const [keterangan, setKeterangan] = useState('');
  const [kategori, setKategori] = useState('Penjualan / Masuk');
  const [nominal, setNominal] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTanggal(getTodayISO());
    setJenis('masuk');
    setKeterangan('');
    setKategori('Penjualan / Masuk');
    setNominal('');
  };

  const handleJenisChange = (val) => {
    setJenis(val);
    if (val === 'masuk') {
      setKategori('Penjualan / Masuk');
    } else if (kategori === 'Penjualan / Masuk') {
      setKategori('Kardus');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const amount = Number(nominal) || 0;
      const payload = {
        tanggal,
        keterangan: keterangan.trim(),
        kategori,
        masuk: jenis === 'masuk' ? amount : 0,
        keluar: jenis === 'keluar' ? amount : 0,
      };
      if (editingId) {
        await updateDoc(doc(db, 'kas', editingId), payload);
      } else {
        await addDoc(collection(db, 'kas'), {
          ...payload,
          createdAt: Date.now(),
        });
      }
      resetForm();
    } catch (err) {
      alert('Gagal menyimpan pembukuan uang: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (r) => {
    setEditingId(r.id);
    setTanggal(r.tanggal || getTodayISO());
    setKeterangan(r.keterangan || '');
    setKategori(r.kategori || 'Lainnya');
    if (r.masuk > 0) {
      setJenis('masuk');
      setNominal(String(r.masuk));
    } else {
      setJenis('keluar');
      setNominal(String(r.keluar));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus transaksi kas ini?')) return;
    await deleteDoc(doc(db, 'kas', id));
  };

  const totalMasuk = rows.reduce((s, r) => s + r.masuk, 0);
  const totalKeluar = rows.reduce((s, r) => s + r.keluar, 0);
  const saldoAkhir = rows.length > 0 ? rows[rows.length - 1].saldoBerjalan : 0;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            {editingId ? 'Edit Transaksi Kas' : 'Input Pembukuan Uang'}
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

        <div className="flex gap-2 mb-4">
          <button
            type="button"
            onClick={() => handleJenisChange('masuk')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              jenis === 'masuk'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            + Uang Masuk
          </button>
          <button
            type="button"
            onClick={() => handleJenisChange('keluar')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              jenis === 'keluar'
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            - Uang Keluar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">Keterangan</label>
            <input
              type="text"
              required
              list="kas-ket-list"
              placeholder="cth: AMF, Ramond, Solar, PLN, Kardus"
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <datalist id="kas-ket-list">
              <option value="AMF" />
              <option value="Ramond" />
              <option value="Adin" />
              <option value="Mpit Mapur" />
              <option value="Kardus" />
              <option value="Solar" />
              <option value="PLN" />
              <option value="Banu Makan" />
              <option value="Reno" />
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Kategori Warna</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
            >
              {KATEGORI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nominal (Rp)</label>
            <FormattedNumberInput
              required
              placeholder="cth: 4.517.000"
              value={nominal}
              onChange={setNominal}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold"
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
            {saving ? 'Menyimpan...' : editingId ? 'Update Transaksi' : 'Simpan Transaksi Kas'}
          </button>
        </div>
      </form>

      {/* Tabel */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-300 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Tanggal</th>
                <th className="px-4 py-3 text-left">Keterangan</th>
                <th className="px-4 py-3 text-left">Kategori</th>
                <th className="px-4 py-3 text-right">Uang Masuk</th>
                <th className="px-4 py-3 text-right">Uang Keluar</th>
                <th className="px-4 py-3 text-right">Saldo Berjalan</th>
                <th className="px-4 py-3 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Belum ada transaksi kas pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className={`${getRowColorClass(r.kategori, r.masuk)} transition`}>
                    <td className="px-4 py-2.5 whitespace-nowrap font-medium text-slate-800">
                      {formatTanggalLengkap(r.tanggal)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{r.keterangan}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{r.kategori}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {r.masuk > 0 ? formatRupiah(r.masuk) : ''}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {r.keluar > 0 ? formatRupiah(r.keluar) : ''}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold">
                      {formatRupiah(r.saldoBerjalan)}
                    </td>
                    <td className="px-4 py-2.5 text-center whitespace-nowrap no-print">
                      <button
                        onClick={() => handleEdit(r)}
                        className="p-1.5 text-slate-600 hover:text-blue-700"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 text-slate-600 hover:text-red-700"
                        title="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
              <tr>
                <td colSpan={3} className="px-4 py-3">TOTAL PERIODE</td>
                <td className="px-4 py-3 text-right text-emerald-700">{formatRupiah(totalMasuk)}</td>
                <td className="px-4 py-3 text-right text-red-600">{formatRupiah(totalKeluar)}</td>
                <td className="px-4 py-3 text-right">{formatRupiah(saldoAkhir)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
