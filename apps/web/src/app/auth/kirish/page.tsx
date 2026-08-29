"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Mail, Lock, ShieldCheck, Key, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useScript } from '@/components/script-provider';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useScript();
  const [email, setEmail] = useState("admin@smartinfo.uz");
  const [password, setPassword] = useState("admin123");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const fillAdmin = () => {
    setEmail("admin@smartinfo.uz");
    setPassword("admin123");
    setErrorMsg("");
  };

  const fillUser = () => {
    setEmail("alisher@smartinfo.uz");
    setPassword("user123");
    setErrorMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!data.ok) {
        setErrorMsg(data.error?.message || t("Kirishda xatolik yuz berdi", "Киришда хатолик юз берди"));
        setLoading(false);
        return;
      }

      router.push(data.data.redirectUrl || '/cabinet');
    } catch (err) {
      setErrorMsg(t("Tarmoq xatoligi yuz berdi", "Тармоқ хатолиги юз берди"));
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-6">

      {/* Title */}
      <div>
        <h2 className="text-3xl font-black text-content tracking-tight">
          {t("Tizimga Kirish", "Тизимга Кириш")}
        </h2>
        <p className="text-content-muted text-xs mt-1.5">
          {t("SmartInfo platformasidagi hisobingizga kiring.", "SmartInfo платформасидаги ҳисобингизга киринг.")}
        </p>
      </div>

      {/* Quick Credentials Demo Buttons */}
      <div className="p-3.5 rounded-2xl bg-panel border border-border space-y-2">
        <div className="text-[11px] font-bold text-content-subtle uppercase tracking-wider flex items-center gap-1">
          <Key className="w-3.5 h-3.5 text-amber-500" />
          {t("Tezkor Kirish (Test Loginlar):", "Тезкор Кириш (Тест Логинлар):")}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={fillAdmin}
            className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold text-left transition-all ${email === 'admin@smartinfo.uz' ? 'bg-purple-500/10 border-purple-500 text-purple-600' : 'bg-surface border-border text-content-muted hover:text-content'}`}
          >
            <span className="block font-black text-purple-600">👑 Admin Login</span>
            <span className="text-[10px] text-content-subtle">admin123</span>
          </button>

          <button
            type="button"
            onClick={fillUser}
            className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold text-left transition-all ${email === 'alisher@smartinfo.uz' ? 'bg-brand-600/10 border-brand-600 text-brand-600' : 'bg-surface border-border text-content-muted hover:text-content'}`}
          >
            <span className="block font-black text-brand-600">👤 User Login</span>
            <span className="text-[10px] text-content-subtle">user123</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Email */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="email">
            {t("Elektron Pochta", "Электрон Почта")}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-content-subtle">
              <Mail className="h-4 w-4" />
            </div>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="admin@smartinfo.uz"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="password">
              {t("Parol", "Пароль")}
            </label>
            <Link href="/auth/parolni-tikla" className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors">
              {t("Parolni unutdingizmi?", "Паролни унутдингизми?")}
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-content-subtle">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-brand-600/25 active:scale-95 cursor-pointer mt-2 disabled:opacity-50"
        >
          <span>{loading ? t("Tekshirilmoqda...", "Текширилмоқда...") : t("Tizimga Kirish", "Тизимга Кириш")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Register Link */}
      <div className="pt-4 border-t border-border/60 text-center text-xs text-content-muted">
        {t("Hisobingiz yo'qmi?", "Ҳисобингиз йўқми?")}{' '}
        <Link href="/auth/royxat" className="font-bold text-brand-600 hover:text-brand-700 transition-colors">
          {t("Ro'yxatdan o'tish", "Рўйхатдан ўтиш")}
        </Link>
      </div>

    </div>
  );
}
