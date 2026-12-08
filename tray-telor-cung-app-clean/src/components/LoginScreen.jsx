import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, CloudCog, CheckCircle2, AlertCircle } from 'lucide-react';
import { auth, signInWithEmailAndPassword, sendPasswordResetEmail } from '../firebase';

export default function LoginScreen({ onOpenCloudSettings }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!auth) {
      setErrorMsg('Konfigurasi Firebase belum terpasang.');
      return;
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = err?.code || '';
      if (code.includes('invalid-credential') || code.includes('user-not-found') || code.includes('wrong-password')) {
        setErrorMsg('Email atau password salah.');
      } else if (code.includes('too-many-requests')) {
        setErrorMsg('Terlalu banyak percobaan login. Coba lagi beberapa saat.');
      } else {
        setErrorMsg('Gagal masuk. Periksa koneksi internet dan akun Firebase.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    setErrorMsg('');
    setInfoMsg('');
    if (!email.trim()) {
      setErrorMsg('Masukkan email terlebih dahulu untuk reset password.');
      return;
    }
    if (!auth) return;
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg('Link reset password telah dikirim ke email tersebut.');
    } catch {
      setErrorMsg('Gagal mengirim email reset password.');
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/logo.png"
            alt="Tray Telor CUNG"
            className="w-20 h-20 mx-auto rounded-2xl object-contain bg-white border border-stone-200 p-1 shadow-sm"
          />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-stone-900">Tray Telor CUNG</h1>
            <p className="text-xs font-semibold text-emerald-800 mt-0.5">
              Pembukuan Produksi &amp; Keuangan · EST. 2023
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-stone-700 mb-1.5">Email Akun</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-300 pl-10 pr-3.5 py-2.5 text-xs font-medium focus:outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-stone-300 pl-10 pr-10 py-2.5 text-xs font-medium focus:outline-none focus:border-emerald-700"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-emerald-800 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-900 hover:bg-emerald-950 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl transition shadow-sm"
          >
            {loading ? 'Memproses Masuk...' : 'Masuk ke Aplikasi'}
          </button>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleResetPassword}
              className="text-[11px] font-semibold text-stone-500 hover:text-emerald-800"
            >
              Lupa password?
            </button>
            <button
              type="button"
              onClick={onOpenCloudSettings}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-emerald-800"
            >
              <CloudCog className="w-3.5 h-3.5" /> Pengaturan Cloud
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
