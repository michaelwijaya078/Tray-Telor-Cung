import React, { useState } from 'react';
import { X, Cloud, Trash2, CheckCircle2 } from 'lucide-react';
import { readSavedCloudConfig, saveCloudConfig, clearCloudConfig } from '../firebase';

export default function CloudSetupModal({ onClose }) {
  const existing = readSavedCloudConfig() || {};
  const [form, setForm] = useState({
    apiKey: existing.apiKey || '',
    authDomain: existing.authDomain || '',
    projectId: existing.projectId || '',
    storageBucket: existing.storageBucket || '',
    messagingSenderId: existing.messagingSenderId || '',
    appId: existing.appId || '',
  });
  const [rawSnippet, setRawSnippet] = useState('');
  const [msg, setMsg] = useState('');

  function handleParseSnippet() {
    setMsg('');
    const extract = (key) => {
      const m = rawSnippet.match(new RegExp(`${key}\s*:\s*["']([^"']+)["']`));
      return m ? m[1] : '';
    };
    const next = {
      apiKey: extract('apiKey') || form.apiKey,
      authDomain: extract('authDomain') || form.authDomain,
      projectId: extract('projectId') || form.projectId,
      storageBucket: extract('storageBucket') || form.storageBucket,
      messagingSenderId: extract('messagingSenderId') || form.messagingSenderId,
      appId: extract('appId') || form.appId,
    };
    if (!next.apiKey || !next.projectId) {
      setMsg('Tidak ditemukan apiKey / projectId pada teks yang ditempel.');
      return;
    }
    setForm(next);
    setMsg('Konfigurasi berhasil dibaca. Klik Simpan & Muat Ulang.');
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.apiKey.trim() || !form.projectId.trim()) {
      setMsg('API Key dan Project ID wajib diisi.');
      return;
    }
    saveCloudConfig({
      apiKey: form.apiKey.trim(),
      authDomain: form.authDomain.trim() || `${form.projectId.trim()}.firebaseapp.com`,
      projectId: form.projectId.trim(),
      storageBucket: form.storageBucket.trim() || `${form.projectId.trim()}.firebasestorage.app`,
      messagingSenderId: form.messagingSenderId.trim(),
      appId: form.appId.trim(),
    });
    window.location.reload();
  }

  function handleClear() {
    if (!window.confirm('Lepas koneksi Firebase di perangkat ini dan kembali ke Mode Lokal?')) return;
    clearCloudConfig();
    window.location.reload();
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-stone-200 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2 font-extrabold text-sm text-stone-900">
            <Cloud className="w-4 h-4 text-emerald-700" /> Pengaturan Firebase Cloud — Tray Telor CUNG
          </div>
          <button type="button" onClick={onClose} className="p-1 text-stone-400 hover:text-stone-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 bg-stone-50 border border-stone-200/80 rounded-2xl p-3">
          <label className="block font-semibold text-stone-700">
            Tempel potongan firebaseConfig (opsional, otomatis terisi)
          </label>
          <textarea
            rows={3}
            value={rawSnippet}
            onChange={(e) => setRawSnippet(e.target.value)}
            placeholder={'apiKey: "...",
authDomain: "...",
projectId: "...",'}
            className="w-full rounded-xl border border-stone-300 bg-white p-2.5 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={handleParseSnippet}
            className="px-3 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[11px]"
          >
            Baca Konfigurasi Otomatis
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-600 mb-1">API Key *</label>
              <input
                type="text"
                required
                value={form.apiKey}
                onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-600 mb-1">Project ID *</label>
              <input
                type="text"
                required
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-600 mb-1">Auth Domain</label>
              <input
                type="text"
                value={form.authDomain}
                onChange={(e) => setForm({ ...form, authDomain: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-stone-600 mb-1">App ID</label>
              <input
                type="text"
                value={form.appId}
                onChange={(e) => setForm({ ...form, appId: e.target.value })}
                className="w-full rounded-xl border border-stone-300 px-3 py-2"
              />
            </div>
          </div>

          {msg && (
            <div className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {existing?.apiKey ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" /> Lepas Cloud
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-stone-200 text-stone-700 font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-950 text-white font-bold"
              >
                Simpan &amp; Muat Ulang
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
