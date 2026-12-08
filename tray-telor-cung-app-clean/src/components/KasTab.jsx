import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Search, X } from 'lucide-react';
import { formatDateShort, formatDotInput, formatRp, parseDigits, todayISO } from '../utils/formatters';

const KATEGORI_KAS = [
  'Penjualan Tray',
  'Kardus',
  'Gaji',
  'Solar',
  'PLN',
  'Makan',
  'Perawatan Mesin',
  'Lain-Lain',
];

const ROW_STYLE = {
  'Kardus': 'bg-orange-100/75 hover:bg-orange-100',
  'Gaji': 'bg-sky-100/75 hover:bg-sky-100',
  'Solar': 'bg-cyan-100/75 hover:bg-cyan-100',
  'PLN': 'bg-yellow-100/80 hover:bg-yellow-100',
  'Makan': 'bg-fuchsia-100/70 hover:bg-fuchsia-100',
  'Perawatan Mesin': 'bg-indigo-100/70 hover:bg-indigo-100',
};

export default function KasTab({ monthData, updateMonth }) {
  const [filterKat, setFilterKat] = useState('Semua');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    tanggal: todayISO(),
    tipe: 'masuk',
    kategori: 'Penjualan Tray',
    uraian: '',
    nominal: '',
  });

  const rowsWithBalance = useMemo(() => {
    const sorted = [...(monthData.kas || [])].sort((a, b) =>
      (a.tanggal || '').localeCompare(b.tanggal || '')
    );
    let saldo = Number(monthData.saldoAwalKas) || 0;
    return sorted.map((r) => {
      saldo += (Number(r.pemasukan) || 0) - (Number(r.pengeluaran) || 0);
      return { ...r, saldo };
    });
  }, [monthData.kas, monthData.saldoAwalKas]);

  const filtered = useMemo(() => {
    return rowsWithBalance.filter((r) => {
      if (filterKat !== 'Semua' && r.kategori !== filterKat) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (r.uraian || '').toLowerCase().includes(q) ||
          (r.kategori || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rowsWithBalance, filterKat, search]);

  const totalMasuk = filtered.reduce((s, r) => s + (Number(r.pemasukan) || 0), 0);
  const totalKeluar = filtered.reduce((s, r) => s + (Number(r.pengeluaran) || 0), 0);
  const saldoAkhir = rowsWithBalance.length
    ? rowsWithBalance[rowsWithBalance.length - 1].saldo
    : Number(monthData.saldoAwalKas) || 0;

  function handleAdd(e) {
    e.preventDefault();
    const nom = parseDigits(form.nominal);
    if (!nom || !form.uraian.trim()) return;
    const item = {
      id: 'kas-' + Date.now(),
      tanggal: form.tanggal,
      kategori: form.kategori,
      uraian: form.uraian.trim(),
      pemasukan: form.tipe === 'masuk' ? nom : 0,
      pengeluaran: form.tipe === 'keluar' ? nom : 0,
    };
    updateMonth((prev) => ({ ...prev, kas: [...(prev.kas || []), item] }));
    setForm((f) => ({ ...f, uraian: '', nominal: '' }));
  }

  function handleDelete(id) {
    if (!window.confirm('Hapus transaksi ini dari pembukuan uang?')) return;
    updateMonth((prev) => ({ ...prev, kas: (prev.kas || []).filter((r) => r.id !== id) }));
  }

  return (
    <div className="space-y-6 tabular-nums">
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <label className="text-xs font-medium text-stone-500">Saldo Awal Kas (Edit)</label>
          <div className="mt-1.5 relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={formatDotInput(monthData.saldoAwalKas || 0)}
              onChange={(e) =>
                updateMonth((prev) => ({ ...prev, saldoAwalKas: parseDigits(e.target.value) }))
              }
              className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-3 py-1.5 text-sm font-bold text-stone-900 focus:outline-none focus:border-emerald-700"
            />
          </div>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Total Pemasukan</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1.5">{formatRp(totalMasuk)}</div>
        </div>
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4">
          <div className="text-xs text-stone-500">Total Pengeluaran</div>
          <div className="text-xl font-extrabold text-rose-600 mt-1.5">{formatRp(totalKeluar)}</div>
        </div>
        <div className="bg-emerald-900 text-white rounded-3xl p-4">
          <div className="text-xs text-emerald-200">Saldo Kas Akhir</div>
          <div className="text-xl font-extrabold text-amber-300 mt-1.5">{formatRp(saldoAkhir)}</div>
        </div>
      </div>

      {/* Form Kas */}
      <form onSubmit={handleAdd} className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-3">
        <h2 className="text-sm font-bold text-stone-900">Catat Transaksi Kas Baru</h2>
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
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Arus Kas</label>
            <select
              value={form.tipe}
              onChange={(e) => {
                const tipe = e.target.value;
                setForm({
                  ...form,
                  tipe,
                  kategori: tipe === 'masuk' ? 'Penjualan Tray' : 'Kardus',
                });
              }}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            >
              <option value="masuk">Pemasukan (+)</option>
              <option value="keluar">Pengeluaran (-)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Kategori</label>
            <select
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            >
              {KATEGORI_KAS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Uraian</label>
            <input
              type="text"
              required
              placeholder="AMF / Solar / Gaji Ika..."
              value={form.uraian}
              onChange={(e) => setForm({ ...form, uraian: e.target.value })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-stone-500 mb-1">Nominal (Rp)</label>
            <input
              type="text"
              inputMode="numeric"
              required
              placeholder="0"
              value={form.nominal}
              onChange={(e) => setForm({ ...form, nominal: formatDotInput(e.target.value) })}
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-emerald-700"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Tambah
            </button>
          </div>
        </div>
      </form>

      {/* Filter & Tabel */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['Semua', ...KATEGORI_KAS].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKat(k)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  filterKat === k
                    ? 'bg-emerald-800 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari uraian..."
              className="w-full pl-8 pr-8 py-1.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:border-emerald-700"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Tanggal</th>
                <th className="text-left px-4 py-3 font-semibold">Kategori</th>
                <th className="text-left px-4 py-3 font-semibold">Uraian</th>
                <th className="text-right px-4 py-3 font-semibold">Pemasukan</th>
                <th className="text-right px-4 py-3 font-semibold">Pengeluaran</th>
                <th className="text-right px-4 py-3 font-semibold">Saldo</th>
                <th className="w-10 px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-stone-400">
                    Tidak ada transaksi pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const isOut = (Number(r.pengeluaran) || 0) > 0;
                  const rowCls = isOut
                    ? ROW_STYLE[r.kategori] || 'bg-rose-50/60 hover:bg-rose-50'
                    : 'bg-white hover:bg-stone-50';
                  return (
                    <tr key={r.id} className={rowCls}>
                      <td className="px-4 py-2.5 text-xs font-semibold text-stone-700 whitespace-nowrap">
                        {formatDateShort(r.tanggal)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/80 border border-stone-200/80 text-stone-800">
                          {r.kategori}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-stone-900">{r.uraian}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                        {r.pemasukan > 0 ? formatRp(r.pemasukan) : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-stone-900">
                        {r.pengeluaran > 0 ? formatRp(r.pengeluaran) : '-'}
                      </td>
                      <td className={`px-4 py-2.5 text-right font-bold ${r.saldo < 0 ? 'text-rose-600' : 'text-stone-900'}`}>
                        {formatRp(r.saldo)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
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
