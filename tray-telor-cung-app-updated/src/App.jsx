import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import LoginScreen from './components/LoginScreen';
import KeseluruhanTab from './components/KeseluruhanTab';
import ProduksiTab from './components/ProduksiTab';
import KardusTab from './components/KardusTab';
import PenjualanTab from './components/PenjualanTab';
import KasTab from './components/KasTab';
import {
  computeKardusLedger,
  computeKasLedger,
  filterByMonth,
  sortChronological,
} from './utils/calculations';
import { formatBulanLabel, getCurrentMonthYM } from './utils/formatters';
import { exportAllToExcel } from './utils/exportExcel';
import {
  LayoutDashboard,
  Factory,
  Package,
  ShoppingBag,
  Wallet,
  Download,
  LogOut,
  Calendar,
} from 'lucide-react';

const TABS = [
  { id: 'keseluruhan', label: 'Keseluruhan', icon: LayoutDashboard },
  { id: 'produksi', label: 'Produksi', icon: Factory },
  { id: 'kardus', label: 'Pembelian Kardus', icon: Package },
  { id: 'penjualan', label: 'Penjualan Rak Kertas', icon: ShoppingBag },
  { id: 'kas', label: 'Pembukuan Uang', icon: Wallet },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState('keseluruhan');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthYM());

  const [produksiRaw, setProduksiRaw] = useState([]);
  const [kardusRaw, setKardusRaw] = useState([]);
  const [penjualanRaw, setPenjualanRaw] = useState([]);
  const [kasRaw, setKasRaw] = useState([]);
  const [saldoAwal, setSaldoAwal] = useState({
    saldoKasAwalRp: 0,
    stokKardusAwalKg: 0,
    nilaiKardusAwalRp: 0,
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubProduksi = onSnapshot(collection(db, 'produksi'), (snap) => {
      setProduksiRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubKardus = onSnapshot(collection(db, 'kardus'), (snap) => {
      setKardusRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubPenjualan = onSnapshot(collection(db, 'penjualan'), (snap) => {
      setPenjualanRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubKas = onSnapshot(collection(db, 'kas'), (snap) => {
      setKasRaw(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    const unsubSaldo = onSnapshot(doc(db, 'settings', 'saldoAwal'), (snap) => {
      if (snap.exists()) {
        setSaldoAwal(snap.data());
      }
    });

    return () => {
      unsubProduksi();
      unsubKardus();
      unsubPenjualan();
      unsubKas();
      unsubSaldo();
    };
  }, [user]);

  // Daftar bulan yang tersedia dari seluruh data + bulan berjalan
  const availableMonths = useMemo(() => {
    const set = new Set([getCurrentMonthYM()]);
    [...produksiRaw, ...kardusRaw, ...penjualanRaw, ...kasRaw].forEach((r) => {
      if (r.tanggal && r.tanggal.length >= 7) {
        set.add(r.tanggal.slice(0, 7));
      }
    });
    return Array.from(set).sort().reverse();
  }, [produksiRaw, kardusRaw, penjualanRaw, kasRaw]);

  // Hitung ledger kronologis penuh agar saldo berjalan selalu akurat lintas bulan
  const kardusLedgerAll = useMemo(
    () => computeKardusLedger(kardusRaw, saldoAwal),
    [kardusRaw, saldoAwal]
  );
  const kasLedgerAll = useMemo(
    () => computeKasLedger(kasRaw, saldoAwal),
    [kasRaw, saldoAwal]
  );

  // Data sesuai filter bulan
  const produksiRows = useMemo(
    () => filterByMonth(sortChronological(produksiRaw), selectedMonth),
    [produksiRaw, selectedMonth]
  );
  const kardusRows = useMemo(
    () => filterByMonth(kardusLedgerAll, selectedMonth),
    [kardusLedgerAll, selectedMonth]
  );
  const penjualanRows = useMemo(
    () => filterByMonth(sortChronological(penjualanRaw), selectedMonth),
    [penjualanRaw, selectedMonth]
  );
  const kasRows = useMemo(
    () => filterByMonth(kasLedgerAll, selectedMonth),
    [kasLedgerAll, selectedMonth]
  );

  // Ringkasan KPI
  const summary = useMemo(() => {
    const totalProduksiTray = produksiRows.reduce((s, r) => s + (Number(r.hasilTray) || 0), 0);
    const totalGilingKg = produksiRows.reduce((s, r) => s + (Number(r.gilingKg) || 0), 0);
    const totalGaji = produksiRows.reduce((s, r) => s + (Number(r.gaji) || 0), 0);
    const gramPerTray = totalProduksiTray > 0 ? (totalGilingKg * 1000) / totalProduksiTray : 0;

    const totalKardusMasukKg = kardusRows.reduce((s, r) => s + r.masukKg, 0);
    const totalBiayaKardus = kardusRows.reduce((s, r) => s + r.biayaKeluarRp, 0);

    // Stok akhir pada akhir periode (atau saldo awal jika belum ada transaksi)
    const lastKardus =
      kardusRows.length > 0
        ? kardusRows[kardusRows.length - 1]
        : kardusLedgerAll.length > 0
        ? kardusLedgerAll[kardusLedgerAll.length - 1]
        : null;
    const stokKardusAkhirKg = lastKardus
      ? lastKardus.stokBerjalanKg
      : Number(saldoAwal.stokKardusAwalKg) || 0;
    const nilaiKardusAkhirRp = lastKardus
      ? lastKardus.nilaiPersediaanRp
      : Number(saldoAwal.nilaiKardusAwalRp) || 0;

    const totalPenjualanTray = penjualanRows.reduce((s, r) => s + (Number(r.jumlahTray) || 0), 0);
    const totalOmzet = penjualanRows.reduce(
      (s, r) => s + (Number(r.jumlahTray) || 0) * (Number(r.hargaSatuan) || 0),
      0
    );
    const avgHargaJual = totalPenjualanTray > 0 ? totalOmzet / totalPenjualanTray : 0;

    const totalKasMasuk = kasRows.reduce((s, r) => s + r.masuk, 0);
    const totalKasKeluar = kasRows.reduce((s, r) => s + r.keluar, 0);
    const lastKas =
      kasRows.length > 0
        ? kasRows[kasRows.length - 1]
        : kasLedgerAll.length > 0
        ? kasLedgerAll[kasLedgerAll.length - 1]
        : null;
    const saldoKasAkhir = lastKas
      ? lastKas.saldoBerjalan
      : Number(saldoAwal.saldoKasAwalRp) || 0;

    return {
      totalProduksiTray,
      totalGilingKg,
      totalGaji,
      gramPerTray,
      totalKardusMasukKg,
      totalBiayaKardus,
      stokKardusAkhirKg,
      nilaiKardusAkhirRp,
      totalPenjualanTray,
      totalOmzet,
      avgHargaJual,
      totalKasMasuk,
      totalKasKeluar,
      saldoKasAkhir,
    };
  }, [produksiRows, kardusRows, kardusLedgerAll, penjualanRows, kasRows, kasLedgerAll, saldoAwal]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300 text-sm">
        Memuat Tray Telor CUNG...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm overflow-hidden border border-amber-500/40 shrink-0">
              <img
                src="/logo.png"
                alt="Logo Tray Telor CUNG"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">Tray Telor CUNG</h1>
              <p className="text-[11px] text-slate-400">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Bulan */}
            <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-medium text-white focus:outline-none"
              >
                <option value="ALL" className="text-slate-900">Semua Periode</option>
                {availableMonths.map((ym) => (
                  <option key={ym} value={ym} className="text-slate-900">
                    {formatBulanLabel(ym)}
                  </option>
                ))}
              </select>
            </div>

            {/* Export Excel */}
            <button
              onClick={() =>
                exportAllToExcel({
                  selectedMonth,
                  produksiRows,
                  kardusRows,
                  penjualanRows,
                  kasRows,
                  summary,
                })
              }
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>

            {/* Logout */}
            <button
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-2 rounded-xl transition"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto pb-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                  active
                    ? 'border-amber-400 text-amber-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {activeTab === 'keseluruhan' && (
          <KeseluruhanTab
            selectedMonth={selectedMonth}
            summary={summary}
            penjualanRows={penjualanRows}
            kasRows={kasRows}
            saldoAwal={saldoAwal}
          />
        )}
        {activeTab === 'produksi' && <ProduksiTab rows={produksiRows} />}
        {activeTab === 'kardus' && <KardusTab rows={kardusRows} />}
        {activeTab === 'penjualan' && <PenjualanTab rows={penjualanRows} />}
        {activeTab === 'kas' && <KasTab rows={kasRows} />}
      </main>
    </div>
  );
}
