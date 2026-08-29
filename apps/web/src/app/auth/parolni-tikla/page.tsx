"use client";

import Link from 'next/link';
import { ArrowRight, Mail, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useScript } from '@/components/script-provider';

export default function ForgotPasswordPage() {
  const { t } = useScript();
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!data.ok) {
        setErrorMsg(data.error?.message || t("Xatolik yuz berdi", "Хатолик юз берди"));
        setLoading(false);
        return;
      }

      setSent(true);
    } catch (err) {
      setErrorMsg(t("Tarmoq xatoligi yuz berdi", "Тармоқ хатолиги юз берди"));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col space-y-6">
        <div>
          <h2 className="text-3xl font-black text-content tracking-tight">
            {t("Pochtangizni tekshiring", "Почтангизни текширинг")}
          </h2>
          <p className="text-content-muted text-sm mt-3 leading-relaxed">
            {t(
              "Agar bu elektron pochta bazamizda mavjud bo'lsa, unga parolni tiklash havolasi yuborildi. Havola 1 soat davomida amal qiladi.",
              "Агар бу электрон почта базамизда мавжуд бўлса, унга паролни тиклаш ҳаволаси юборилди. Ҳавола 1 соат давомида амал қилади."
            )}
          </p>
        </div>
        <Link href="/auth/kirish" className="inline-flex items-center gap-2 text-brand-600 font-bold text-sm">
          <ArrowLeft className="w-4 h-4" />
          {t("Tizimga kirishga qaytish", "Тизимга киришга қайтиш")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-6">

      <div>
        <h2 className="text-3xl font-black text-content tracking-tight">
          {t("Parolni Tiklash", "Паролни Тиклаш")}
        </h2>
        <p className="text-content-muted text-xs mt-1.5">
          {t("Elektron pochtangizni kiriting, sizga parolni tiklash havolasini yuboramiz.", "Электрон почтангизни киритинг, сизга паролни тиклаш ҳаволасини юборамиз.")}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-brand-600/25 active:scale-95 cursor-pointer mt-2 disabled:opacity-50"
        >
          <span>{loading ? t("Yuborilmoqda...", "Юборилмоқда...") : t("Havola Yuborish", "Ҳавола Юбориш")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="pt-4 border-t border-border/60 text-center text-xs text-content-muted">
        <Link href="/auth/kirish" className="font-bold text-brand-600 hover:text-brand-700 transition-colors">
          {t("Tizimga kirishga qaytish", "Тизимга киришга қайтиш")}
        </Link>
      </div>

    </div>
  );
}
