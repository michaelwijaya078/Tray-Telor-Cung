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

const LOGO_URL =
  'data:image/webp;base64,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';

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

  // Pasang ikon logo ke tab browser & ikon aplikasi (Home Screen)
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = 192;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 192, 192);
        ctx.drawImage(img, 0, 0, 192, 192);
        const pngUrl = canvas.toDataURL('image/png');

        const upsertLink = (rel, href, type) => {
          let el = document.querySelector(`link[rel="${rel}"]`);
          if (!el) {
            el = document.createElement('link');
            el.setAttribute('rel', rel);
            document.head.appendChild(el);
          }
          if (type) el.setAttribute('type', type);
          el.setAttribute('href', href);
        };

        upsertLink('icon', pngUrl, 'image/png');
        upsertLink('shortcut icon', pngUrl, 'image/png');
        upsertLink('apple-touch-icon', pngUrl);

        const manifestObj = {
          name: 'Tray Telor CUNG',
          short_name: 'Tray CUNG',
          start_url: '/',
          display: 'standalone',
          background_color: '#020617',
          theme_color: '#020617',
          icons: [
            { src: pngUrl, sizes: '192x192', type: 'image/png' },
            { src: pngUrl, sizes: '512x512', type: 'image/png' },
          ],
        };
        const manifestBlob = new Blob([JSON.stringify(manifestObj)], {
          type: 'application/manifest+json',
        });
        upsertLink('manifest', URL.createObjectURL(manifestBlob));
      } catch (e) {
        // Abaikan jika browser membatasi canvas
      }
    };
    img.src = LOGO_URL;
  }, []);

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

  const availableMonths = useMemo(() => {
    const set = new Set([getCurrentMonthYM()]);
    [...produksiRaw, ...kardusRaw, ...penjualanRaw, ...kasRaw].forEach((r) => {
      if (r.tanggal && r.tanggal.length >= 7) {
        set.add(r.tanggal.slice(0, 7));
      }
    });
    return Array.from(set).sort().reverse();
  }, [produksiRaw, kardusRaw, penjualanRaw, kasRaw]);

  const kardusLedgerAll = useMemo(
    () => computeKardusLedger(kardusRaw, saldoAwal),
    [kardusRaw, saldoAwal]
  );
  const kasLedgerAll = useMemo(
    () => computeKasLedger(kasRaw, saldoAwal),
    [kasRaw, saldoAwal]
  );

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

  const summary = useMemo(() => {
    const totalProduksiTray = produksiRows.reduce((s, r) => s + (Number(r.hasilTray) || 0), 0);
    const totalGilingKg = produksiRows.reduce((s, r) => s + (Number(r.gilingKg) || 0), 0);
    const totalGaji = produksiRows.reduce((s, r) => s + (Number(r.gaji) || 0), 0);
    const gramPerTray = totalProduksiTray > 0 ? (totalGilingKg * 1000) / totalProduksiTray : 0;

    const totalKardusMasukKg = kardusRows.reduce((s, r) => s + r.masukKg, 0);
    const totalBiayaKardus = kardusRows.reduce((s, r) => s + r.biayaKeluarRp, 0);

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
    return <LoginScreen logoUrl={LOGO_URL} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm overflow-hidden border border-amber-500/40 shrink-0">
              <img
                src={LOGO_URL}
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
