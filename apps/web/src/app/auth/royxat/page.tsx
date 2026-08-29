"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Mail, Lock, User } from 'lucide-react';
import { useState } from 'react';
import { useScript } from '@/components/script-provider';

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useScript();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, email, password })
      });

      const data = await res.json();

      if (!data.ok) {
        setErrorMsg(data.error?.message || t("Ro'yxatdan o'tishda xatolik yuz berdi", "Рўйхатдан ўтишда хатолик юз берди"));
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
          {t("Ro'yxatdan O'tish", "Рўйхатдан Ўтиш")}
        </h2>
        <p className="text-content-muted text-xs mt-1.5">
          {t("Platformada yangi hisob yarating.", "Платформада янги корпоратив ҳисоб яратинг.")}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* Name inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="firstName">
              {t("Ism", "Исм")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-content-subtle">
                <User className="h-4 w-4" />
              </div>
              <input
                id="firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
                placeholder="Alisher"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="lastName">
              {t("Familiya", "Фамилия")}
            </label>
            <input
              id="lastName"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2.5 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="Navoiy"
              required
            />
          </div>
        </div>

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
              className="w-full pl-10 pr-4 py-2.5 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="admin@smartinfo.uz"
              required
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="password">
            {t("Parol", "Пароль")}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-content-subtle">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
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
          <span>{loading ? t("Yaratilmoqda...", "Яратилмоқда...") : t("Hisob Yaratish", "Ҳисоб Яратиш")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Login Link */}
      <div className="pt-4 border-t border-border/60 text-center text-xs text-content-muted">
        {t("Allaqachon hisobingiz bormi?", "Аллақачон ҳисобингиз борми?")}{' '}
        <Link href="/auth/kirish" className="font-bold text-brand-600 hover:text-brand-700 transition-colors">
          {t("Tizimga kiring", "Тизимга киринг")}
        </Link>
      </div>

    </div>
  );
}
