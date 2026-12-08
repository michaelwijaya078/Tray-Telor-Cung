import React, { useMemo } from 'react';
import { TrendingUp, Layers, Scale, Wallet, Factory, ArrowUpRight } from 'lucide-react';
import { computeMonthMetrics } from '../utils/calculations';
import { formatNum, formatRp } from '../utils/formatters';

export default function KeseluruhanTab({ monthData, allMonths, currentMonthKey, onSelectMonth }) {
  const m = useMemo(() => computeMonthMetrics(monthData), [monthData]);

  const monthlyComparison = useMemo(() => {
    return Object.keys(allMonths)
      .sort()
      .map((key) => ({
        key,
        label: allMonths[key].periodeBulan || key,
        ...computeMonthMetrics(allMonths[key]),
      }));
  }, [allMonths]);

  const costBreakdown = [
    { label: 'Kardus Terpakai (Giling)', value: m.biayaKardusTerpakai, color: 'bg-amber-600' },
    { label: 'Gaji Karyawan', value: m.biayaGajiEfektif, color: 'bg-emerald-700' },
    { label: 'Solar', value: m.biayaSolar, color: 'bg-sky-600' },
    { label: 'PLN / Listrik', value: m.biayaPLN, color: 'bg-yellow-500' },
    { label: 'Makan & Konsumsi', value: m.biayaMakan, color: 'bg-rose-500' },
    { label: 'Perawatan Mesin', value: m.biayaMesin, color: 'bg-indigo-600' },
    { label: 'Biaya Lain-Lain', value: m.biayaLain, color: 'bg-stone-500' },
  ];

  const marginPerTray = m.avgHargaJual - m.hppPerTray;

  return (
    <div className="space-y-6 tabular-nums">
      {/* Hero Banner */}
      <div className="bg-emerald-900 text-white rounded-3xl p-6 sm:p-7 shadow-sm relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-emerald-800/60 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 text-emerald-100 text-xs font-semibold mb-3">
              <Factory className="w-3.5 h-3.5" /> Ringkasan Bulan {monthData.periodeBulan}
            </div>
            <div className="text-xs text-emerald-200">Estimasi Laba Bersih</div>
            <div className={`text-3xl sm:text-4xl font-extrabold tracking-tight mt-1 ${m.labaBersih < 0 ? 'text-rose-300' : 'text-white'}`}>
              {formatRp(m.labaBersih)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-emerald-200">
              <span>Omzet: <strong className="text-white">{formatRp(m.totalOmzet)}</strong></span>
              <span>Total Biaya: <strong className="text-white">{formatRp(m.totalBiayaProduksi)}</strong></span>
              <span>Saldo Kas: <strong className="text-amber-300">{formatRp(m.saldoAkhirKas)}</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] text-emerald-200">HPP / Lembar</div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">{formatRp(m.hppPerTray)}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] text-emerald-200">Harga Jual Rata²</div>
              <div className="text-lg font-bold text-white mt-0.5">{formatRp(m.avgHargaJual)}</div>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-white/10 backdrop-blur-sm rounded-2xl px-4 py-3 border border-white/10">
              <div className="text-[11px] text-emerald-200">Margin / Lembar</div>
              <div className={`text-lg font-bold mt-0.5 ${marginPerTray < 0 ? 'text-rose-300' : 'text-emerald-200'}`}>
                {formatRp(marginPerTray)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Hasil Produksi</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700"><Layers className="w-4 h-4" /></span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-2">{formatNum(m.totalTray)}</div>
          <div className="text-[11px] text-stone-400 mt-0.5">lembar tray tercetak</div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Efisiensi Kardus</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-700"><Scale className="w-4 h-4" /></span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-2">
            {formatNum(m.gramPerTray, 1)} <span className="text-sm font-semibold text-stone-500">gr</span>
          </div>
          <div className="text-[11px] text-stone-400 mt-0.5">Total giling {formatNum(m.totalGilingKg)} kg</div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Tray Terjual</span>
            <span className="p-2 rounded-xl bg-teal-50 text-teal-700"><TrendingUp className="w-4 h-4" /></span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-2">{formatNum(m.totalJualTray)}</div>
          <div className="text-[11px] text-stone-400 mt-0.5">lembar terjual cash</div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200/80 p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">Sisa Stok Kardus</span>
            <span className="p-2 rounded-xl bg-stone-100 text-stone-700"><Wallet className="w-4 h-4" /></span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-2">
            {formatNum(m.kardus.stokAkhirKg)} <span className="text-sm font-semibold text-stone-500">kg</span>
          </div>
          <div className="text-[11px] text-stone-400 mt-0.5">
            Rata² {formatRp(m.kardus.avgAkhirPerKg)}/kg
          </div>
        </div>
      </div>

      {/* Komposisi Biaya */}
      <div className="bg-white rounded-3xl border border-stone-200/80 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-stone-900">Komposisi Biaya Produksi &amp; Operasional</h2>
            <p className="text-xs text-stone-500">Biaya kardus dihitung dari pemakaian giling (moving average), bukan pembelian mentah</p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-stone-400">Total Biaya</div>
            <div className="text-base font-extrabold text-stone-900">{formatRp(m.totalBiayaProduksi)}</div>
          </div>
        </div>

        <div className="space-y-3">
          {costBreakdown.map((item) => {
            const pct = m.totalBiayaProduksi > 0 ? (item.value / m.totalBiayaProduksi) * 100 : 0;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700">{item.label}</span>
                  <span className="font-bold text-stone-900">
                    {formatRp(item.value)}{' '}
                    <span className="text-stone-400 font-normal">({formatNum(pct, 1)}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${Math.min(100, pct)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Nilai Tray Per Bulan */}
      <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
        <div className="p-5 border-b border-stone-100">
          <h2 className="text-sm sm:text-base font-bold text-stone-900">Nilai Tray Telor Per Bulan</h2>
          <p className="text-xs text-stone-500">Perbandingan produksi, HPP modal, omzet, dan laba bersih antar bulan</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-[11px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Bulan</th>
                <th className="text-right px-4 py-3 font-semibold">Produksi</th>
                <th className="text-right px-4 py-3 font-semibold">Gr/Tray</th>
                <th className="text-right px-4 py-3 font-semibold">Terjual</th>
                <th className="text-right px-4 py-3 font-semibold">Omzet</th>
                <th className="text-right px-4 py-3 font-semibold">HPP/Lbr</th>
                <th className="text-right px-4 py-3 font-semibold">Laba Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {monthlyComparison.map((row) => {
                const isCurrent = row.key === currentMonthKey;
                return (
                  <tr
                    key={row.key}
                    onClick={() => onSelectMonth(row.key)}
                    className={`cursor-pointer transition ${isCurrent ? 'bg-emerald-50/70' : 'hover:bg-stone-50'}`}
                  >
                    <td className="px-4 py-3 font-bold text-stone-900 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {row.label}
                        {isCurrent && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-700" />}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatNum(row.totalTray)}</td>
                    <td className="px-4 py-3 text-right text-stone-600">{formatNum(row.gramPerTray, 1)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatNum(row.totalJualTray)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-800">{formatRp(row.totalOmzet)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-amber-700">{formatRp(row.hppPerTray)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${row.labaBersih < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {formatRp(row.labaBersih)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
