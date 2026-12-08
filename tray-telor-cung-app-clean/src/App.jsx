import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Factory,
  Package,
  ShoppingBag,
  Wallet,
  Calendar,
  Plus,
  FileSpreadsheet,
  Download,
  Upload,
  Cloud,
  CloudOff,
  LogOut,
  Eye,
} from 'lucide-react';
import { computeKardusLedger, computeMonthMetrics } from './utils/calculations';
import { exportTrayExcel } from './utils/exportExcel';
import { formatPeriodeLabel, getNextMonthKey } from './utils/formatters';
import {
  isCloudConfigured,
  auth,
  db,
  onAuthStateChanged,
  signOut,
  doc,
  onSnapshot,
  setDoc,
  DOC_PATH,
} from './firebase';
import LoginScreen from './components/LoginScreen';
import CloudSetupModal from './components/CloudSetupModal';
import KeseluruhanTab from './components/KeseluruhanTab';
import ProduksiTab from './components/ProduksiTab';
import KardusTab from './components/KardusTab';
import PenjualanTab from './components/PenjualanTab';
import KasTab from './components/KasTab';

const STORAGE_KEY = 'tray_telor_cung_v1';
const CLIENT_ID = 'ttc-client-' + Math.random().toString(36).slice(2, 10);
const ADMIN_EMAIL = 'michaelwijaya078@gmail.com';

const NAV_TABS = [
  { id: 'keseluruhan', label: 'Keseluruhan', icon: LayoutGrid },
  { id: 'produksi', label: 'Produksi', icon: Factory },
  { id: 'kardus', label: 'Pembelian Kardus', icon: Package },
  { id: 'penjualan', label: 'Penjualan Rak', icon: ShoppingBag },
  { id: 'kas', label: 'Pembukuan Uang', icon: Wallet },
];

function createEmptyMonth(monthKey, prevMonth) {
  const prevKardus = prevMonth ? computeKardusLedger(prevMonth) : null;
  const prevMetrics = prevMonth ? computeMonthMetrics(prevMonth) : null;
  return {
    periodeBulan: formatPeriodeLabel(monthKey),
    saldoAwalKas: prevMetrics ? prevMetrics.saldoAkhirKas : 0,
    stokAwalKardusKg: prevKardus ? prevKardus.stokAkhirKg : 0,
    nilaiAwalKardusRp: prevKardus ? Math.round(prevKardus.nilaiAkhirRp) : 0,
    produksi: [],
    pembelianKardus: [],
    penjualan: [],
    kas: [],
  };
}

function loadInitialRoot() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.months && Object.keys(parsed.months).length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const now = new Date();
  const defaultKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    activeMonthKey: defaultKey,
    months: {
      [defaultKey]: createEmptyMonth(defaultKey, null),
    },
  };
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isCloudConfigured);
  const [root, setRoot] = useState(loadInitialRoot);
  const [activeTab, setActiveTab] = useState('keseluruhan');
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState(isCloudConfigured ? 'Menghubungkan...' : 'Mode Lokal');
  const fileRef = useRef(null);
  const saveTimerRef = useRef(null);

  const normalizedEmail = (user?.email || '').trim().toLowerCase();
  const isReadOnly = isCloudConfigured ? normalizedEmail !== ADMIN_EMAIL.toLowerCase() : false;

  useEffect(() => {
    if (!isCloudConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isCloudConfigured || !db || !user) return;
    setSyncStatus('Menyinkronkan...');
    const ref = doc(db, DOC_PATH[0], DOC_PATH[1]);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const payload = snap.data();
          if (payload?.lastWriter === CLIENT_ID) {
            setSyncStatus('Tersinkron Cloud');
            return;
          }
          if (payload?.data && payload.data.months && Object.keys(payload.data.months).length > 0) {
            setRoot(payload.data);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(payload.data));
            } catch {
              // ignore
            }
          }
          setSyncStatus('Tersinkron Cloud');
        } else {
          if (isReadOnly) {
            setSyncStatus('Mode Lihat Saja');
            return;
          }
          const seed = loadInitialRoot();
          setDoc(ref, { data: seed, lastWriter: CLIENT_ID, updatedAt: new Date().toISOString() })
            .then(() => setSyncStatus('Tersinkron Cloud'))
            .catch(() => setSyncStatus('Gagal tulis Cloud (cek Rules)'));
        }
      },
      () => {
        setSyncStatus('Offline / Cek Rules');
      }
    );
    return () => unsub();
  }, [user, isReadOnly]);

  const monthKeys = Object.keys(root.months).sort();
  const currentKey = root.months[root.activeMonthKey] ? root.activeMonthKey : monthKeys[monthKeys.length - 1];
  const monthData = root.months[currentKey];

  function saveRoot(updater) {
    if (isReadOnly) return;
    setRoot((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (isCloudConfigured && db && user) {
        setSyncStatus('Menyimpan...');
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
          const ref = doc(db, DOC_PATH[0], DOC_PATH[1]);
          setDoc(ref, { data: next, lastWriter: CLIENT_ID, updatedAt: new Date().toISOString() })
            .then(() => setSyncStatus('Tersinkron Cloud'))
            .catch(() => setSyncStatus('Gagal simpan Cloud'));
        }, 400);
      }
      return next;
    });
  }

  function updateMonth(updater) {
    if (isReadOnly) return;
    saveRoot((prev) => {
      const mKey = prev.months[prev.activeMonthKey] ? prev.activeMonthKey : Object.keys(prev.months).sort().pop();
      const curr = prev.months[mKey];
      const nextMonth = typeof updater === 'function' ? updater(curr) : updater;
      return {
        ...prev,
        months: {
          ...prev.months,
          [mKey]: nextMonth,
        },
      };
    });
  }

  function handleSelectMonth(key) {
    setRoot((prev) => {
      const next = { ...prev, activeMonthKey: key };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (!isReadOnly && isCloudConfigured && db && user) {
        const ref = doc(db, DOC_PATH[0], DOC_PATH[1]);
        setDoc(ref, { data: next, lastWriter: CLIENT_ID, updatedAt: new Date().toISOString() }).catch(() => {});
      }
      return next;
    });
  }

  function handleNewMonth() {
    if (isReadOnly) return;
    const latestKey = monthKeys[monthKeys.length - 1];
    const nextKey = getNextMonthKey(latestKey);
    const label = formatPeriodeLabel(nextKey);
    if (
      !window.confirm(
        `Buka pembukuan bulan baru "${label}"?\n\n• Saldo akhir kas & sisa stok kardus bulan sebelumnya otomatis terbawa ke bulan baru.`
      )
    ) {
      return;
    }
    const nextMonth = createEmptyMonth(nextKey, root.months[latestKey]);
    saveRoot((prev) => ({
      activeMonthKey: nextKey,
      months: { ...prev.months, [nextKey]: nextMonth },
    }));
  }

  function handleBackup() {
    const blob = new Blob([JSON.stringify(root, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_Tray_Telor_CUNG_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleRestore(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isReadOnly) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.months) {
          alert('Format file backup tidak sesuai.');
          return;
        }
        if (window.confirm('Timpa data saat ini dengan file backup JSON?')) {
          saveRoot(parsed);
        }
      } catch {
        alert('File backup rusak.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center text-stone-600 text-sm font-semibold">
        Memuat Tray Telor CUNG...
      </div>
    );
  }

  if (isCloudConfigured && !user) {
    return (
      <>
        <LoginScreen onOpenCloudSettings={() => setCloudModalOpen(true)} />
        {cloudModalOpen && <CloudSetupModal onClose={() => setCloudModalOpen(false)} />}
      </>
    );
  }

  return (
    <div className={`min-h-screen bg-[#F7F6F2] text-stone-900 flex flex-col ${isReadOnly ? 'ttc-viewer-mode' : ''}`}>
      {/* Top Bar Modern */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/logo.png"
              alt="Tray Telor CUNG"
              className="w-10 h-10 rounded-xl object-contain bg-white border border-emerald-900/15 shadow-sm p-0.5"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-stone-900">Tray Telor CUNG</span>
                {isReadOnly && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                    <Eye className="w-3 h-3" /> Lihat Saja
                  </span>
                )}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700">
                {monthData.periodeBulan}
                {user?.email ? ` · ${user.email}` : ''}
              </div>
            </div>
          </div>

          {/* Pill Navigation (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 bg-stone-100/90 p-1 rounded-2xl border border-stone-200/70">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-emerald-700 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={currentKey}
                onChange={(e) => handleSelectMonth(e.target.value)}
                className="bg-stone-100 border border-stone-200 text-stone-800 text-xs font-bold rounded-xl pl-8 pr-2.5 py-1.5 focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {monthKeys.map((k) => (
                  <option key={k} value={k}>
                    {root.months[k]?.periodeBulan || formatPeriodeLabel(k)}
                  </option>
                ))}
              </select>
            </div>

            {!isReadOnly && (
              <button
                type="button"
                onClick={handleNewMonth}
                title="Buka Bulan Baru"
                className="inline-flex items-center gap-1 bg-amber-100 hover:bg-amber-200/80 text-amber-900 text-xs font-bold px-2.5 py-1.5 rounded-xl transition"
              >
                <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Bulan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => exportTrayExcel(monthData)}
              title="Export Excel (.xlsx)"
              className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Excel</span>
            </button>

            <button
              type="button"
              disabled={isReadOnly}
              onClick={() => !isReadOnly && setCloudModalOpen(true)}
              title={syncStatus}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                isCloudConfigured
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
              } ${isReadOnly ? 'cursor-default' : ''}`}
            >
              {isCloudConfigured ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">{syncStatus}</span>
            </button>

            {!isReadOnly && (
              <>
                <button
                  type="button"
                  onClick={handleBackup}
                  title="Backup JSON"
                  className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  title="Restore JSON"
                  className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100"
                >
                  <Upload className="w-3.5 h-3.5" />
                </button>
                <input ref={fileRef} type="file" accept=".json" onChange={handleRestore} className="hidden" />
              </>
            )}

            {isCloudConfigured && user && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                title="Keluar"
                className="p-2 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile/Tablet Scrollable Pill Nav */}
        <div className="lg:hidden border-t border-stone-100 px-4 py-2 overflow-x-auto flex items-center gap-1.5">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? 'bg-emerald-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'keseluruhan' && (
          <KeseluruhanTab
            monthData={monthData}
            allMonths={root.months}
            currentMonthKey={currentKey}
            onSelectMonth={handleSelectMonth}
          />
        )}
        {activeTab === 'produksi' && (
          <ProduksiTab monthData={monthData} updateMonth={updateMonth} />
        )}
        {activeTab === 'kardus' && (
          <KardusTab monthData={monthData} updateMonth={updateMonth} />
        )}
        {activeTab === 'penjualan' && (
          <PenjualanTab monthData={monthData} updateMonth={updateMonth} />
        )}
        {activeTab === 'kas' && (
          <KasTab monthData={monthData} updateMonth={updateMonth} />
        )}
      </main>

      {!isReadOnly && cloudModalOpen && <CloudSetupModal onClose={() => setCloudModalOpen(false)} />}
    </div>
  );
}
