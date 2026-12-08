import React, { useState } from 'react';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { formatAngka, formatRupiah, formatTanggalLengkap, getTodayISO } from '../utils/formatters';
import FormattedNumberInput from './FormattedNumberInput';
import { Plus, Trash2, Pencil, X } from 'lucide-react';

export default function KardusTab({ rows }) {
  const [editingId, setEditingId] = useState(null);
  const [tanggal, setTanggal] = useState(getTodayISO());
  const [tipe, setTipe] = useState('masuk'); // 'masuk' | 'keluar'
  const [beratKg, setBeratKg] = useState('');
  const [supplier, setSupplier] = useState('');
  const [hargaPerKg, setHargaPerKg] = useState('');
  const [totalBeliRp, setTotalBeliRp] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTanggal(getTodayISO());
    setTipe('masuk');
    setBeratKg('');
    setSupplier('');
    setHargaPerKg('');
    setTotalBeliRp('');
  };

  const handleBeratChange = (val) => {
    setBeratKg(val);
    const kg = Number(val) || 0;
    const hrg = Number(hargaPerKg) || 0;
    if (kg > 0 && hrg > 0) {
      setTotalBeliRp(String(Math.round(kg * hrg)));
    }
  };

  const handleHargaPerKgChange = (val) => {
    setHargaPerKg(val);
    const kg = Number(beratKg) || 0;
    const hrg = Number(val) || 0;
    if (kg > 0 && hrg > 0) {
      setTotalBeliRp(String(Math.round(kg * hrg)));
    }
  };

  const handleTotalBeliChange = (val) => {
    setTotalBeliRp(val);
    const kg = Number(beratKg) || 0;
    const tot = Number(val) || 0;
    if (kg > 0 && tot > 0) {
      setHargaPerKg(String(Math.round(tot / kg)));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        tanggal,
        masukKg: tipe === 'masuk' ? Number(beratKg) || 0 : 0,
        keluarKg: tipe === 'keluar' ? Number(beratKg) || 0 : 0,
        supplier: tipe === 'masuk' ? supplier.trim() : '',
        totalBeliRp: tipe === 'masuk' ? Number(totalBeliRp) || 0 : 0,
      };
      if (editingId) {
        await updateDoc(doc(db, 'kardus', editingId), payload);
      } else {
        await addDoc(collection(db, 'kardus'), {
          ...payload,
          createdAt: Date.now(),
        });
      }
      resetForm();
    } catch (err) {
      alert('Gagal menyimpan data kardus: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (r) => {
    setEditingId(r.id);
    setTanggal(r.tanggal || getTodayISO());
    if (r.masukKg > 0) {
      setTipe('masuk');
      setBeratKg(String(r.masukKg));
      setSupplier(r.supplier || '');
      setTotalBeliRp(String(r.totalBeliRp || ''));
      setHargaPerKg(r.masukKg > 0 && r.totalBeliRp ? String(Math.round(r.totalBeliRp / r.masukKg)) : '');
    } else {
      setTipe('keluar');
      setBeratKg(String(r.keluarKg || ''));
      setSupplier('');
      setTotalBeliRp('');
      setHargaPerKg('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus mutasi kardus ini?')) return;
    await deleteDoc(doc(db, 'kardus', id));
  };

  const totalMasuk = rows.reduce((s, r) => s + r.masukKg, 0);
  const totalKeluar = rows.reduce((s, r) => s + r.keluarKg, 0);
  const totalBiayaKeluar = rows.reduce((s, r) => s + r.biayaKeluarRp, 0);
  const lastRow = rows.length > 0 ? rows[rows.length - 1] : null;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            {editingId ? 'Edit Mutasi Kardus' : 'Input Pembelian / Pemakaian Kardus'}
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
            onClick={() => setTipe('masuk')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              tipe === 'masuk'
                ? 'bg-orange-500 text-white border-orange-500'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            + Kardus Masuk (Beli)
          </button>
          <button
            type="button"
            onClick={() => setTipe('keluar')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              tipe === 'keluar'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
          >
            - Kardus Keluar (Giling)
          </button>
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {tipe === 'masuk' ? 'Berat Masuk (Kg)' : 'Berat Giling / Keluar (Kg)'}
            </label>
            <FormattedNumberInput
              required
              allowDecimal
              placeholder={tipe === 'masuk' ? 'cth: 1.500' : 'cth: 360'}
              value={beratKg}
              onChange={handleBeratChange}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          {tipe === 'masuk' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Supplier</label>
                <input
                  type="text"
                  list="supplier-list"
                  placeholder="cth: Biksu / Ko Apie"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
                <datalist id="supplier-list">
                  <option value="Biksu" />
                  <option value="Ko Apie" />
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Harga / Kg (Rp)</label>
                <FormattedNumberInput
                  placeholder="cth: 1.850"
                  value={hargaPerKg}
                  onChange={handleHargaPerKgChange}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Total Harga Beli (Rp)</label>
                <FormattedNumberInput
                  required
                  placeholder="cth: 2.775.000"
                  value={totalBeliRp}
                  onChange={handleTotalBeliChange}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Menyimpan...' : editingId ? 'Update Mutasi' : 'Simpan Mutasi Kardus'}
          </button>
        </div>
      </form>

      {/* Tabel */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-serif-ledger">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-300">
              <tr>
                <th className="px-3 py-3 text-left">Tanggal</th>
                <th className="px-3 py-3 text-right text-orange-600">Masuk (Kg)</th>
                <th className="px-3 py-3 text-right text-emerald-700">Keluar (Kg)</th>
                <th className="px-3 py-3 text-right">Stok (Kg)</th>
                <th className="px-3 py-3 text-left text-red-600">Supplier</th>
                <th className="px-3 py-3 text-right">Nilai Persediaan</th>
                <th className="px-3 py-3 text-right">Rata² / Kg</th>
                <th className="px-3 py-3 text-right">Biaya Keluar</th>
                <th className="px-3 py-3 text-center no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400 font-sans text-xs">
                    Belum ada mutasi kardus pada periode ini.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 whitespace-nowrap">{formatTanggalLengkap(r.tanggal)}</td>
                    <td className="px-3 py-2.5 text-right text-orange-600 font-semibold">
                      {r.masukKg > 0 ? formatAngka(r.masukKg) : ''}
                    </td>
                    <td className="px-3 py-2.5 text-right text-emerald-700 font-semibold">
                      {r.keluarKg > 0 ? formatAngka(r.keluarKg) : ''}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold">{formatAngka(r.stokBerjalanKg)}</td>
                    <td className="px-3 py-2.5 text-red-600">{r.supplier || ''}</td>
                    <td className="px-3 py-2.5 text-right">{formatRupiah(r.nilaiPersediaanRp)}</td>
                    <td className="px-3 py-2.5 text-right">{formatRupiah(r.hargaRataRp)}</td>
                    <td className="px-3 py-2.5 text-right">
                      {r.biayaKeluarRp > 0 ? formatRupiah(r.biayaKeluarRp) : 'Rp -'}
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap no-print">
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
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-300">
              <tr>
                <td className="px-3 py-3">TOTAL PERIODE</td>
                <td className="px-3 py-3 text-right text-orange-600">{formatAngka(totalMasuk)}</td>
                <td className="px-3 py-3 text-right text-emerald-700">{formatAngka(totalKeluar)}</td>
                <td className="px-3 py-3 text-right">{lastRow ? formatAngka(lastRow.stokBerjalanKg) : '-'}</td>
                <td></td>
                <td className="px-3 py-3 text-right">
                  {lastRow ? formatRupiah(lastRow.nilaiPersediaanRp) : '-'}
                </td>
                <td className="px-3 py-3 text-right">
                  {lastRow ? formatRupiah(lastRow.hargaRataRp) : '-'}
                </td>
                <td className="px-3 py-3 text-right">{formatRupiah(totalBiayaKeluar)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
