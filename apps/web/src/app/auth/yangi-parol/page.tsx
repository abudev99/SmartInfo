"use client";

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Lock } from 'lucide-react';
import { useState, Suspense } from 'react';
import { useScript } from '@/components/script-provider';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const { t } = useScript();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (password !== confirmPassword) {
      setErrorMsg(t("Parollar mos kelmadi", "Париллар мос келмади"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });

      const data = await res.json();

      if (!data.ok) {
        setErrorMsg(data.error?.message || t("Xatolik yuz berdi", "Хатолик юз берди"));
        setLoading(false);
        return;
      }

      setDone(true);
      setTimeout(() => router.push('/auth/kirish'), 2000);
    } catch (err) {
      setErrorMsg(t("Tarmoq xatoligi yuz berdi", "Тармоқ хатолиги юз берди"));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col space-y-6">
        <h2 className="text-3xl font-black text-content tracking-tight">
          {t("Havola noto'g'ri", "Ҳавола нотўғри")}
        </h2>
        <p className="text-content-muted text-sm">
          {t("Parolni tiklash havolasi topilmadi yoki yaroqsiz.", "Паролни тиклаш ҳаволаси топилмади ёки яроқсиз.")}
        </p>
        <Link href="/auth/parolni-tikla" className="text-brand-600 font-bold text-sm">
          {t("Qaytadan so'rash", "Қайтадан сўраш")}
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col space-y-6">
        <h2 className="text-3xl font-black text-content tracking-tight">
          {t("Parol yangilandi", "Парол янгиланди")}
        </h2>
        <p className="text-content-muted text-sm">
          {t("Endi yangi parolingiz bilan tizimga kirishingiz mumkin. Yo'naltirilmoqda...", "Энди янги паролингиз билан тизимга киришингиз мумкин. Йўналтирилмоқда...")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-6">

      <div>
        <h2 className="text-3xl font-black text-content tracking-tight">
          {t("Yangi Parol O'rnatish", "Янги Парол Ўрнатиш")}
        </h2>
        <p className="text-content-muted text-xs mt-1.5">
          {t("Hisobingiz uchun yangi parol kiriting.", "Ҳисобингиз учун янги парол киритинг.")}
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="password">
            {t("Yangi Parol", "Янги Парол")}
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
              className="w-full pl-10 pr-4 py-3 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-content-muted" htmlFor="confirmPassword">
            {t("Parolni Tasdiqlang", "Паролни Тасдиқланг")}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-content-subtle">
              <Lock className="h-4 w-4" />
            </div>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-panel border border-border rounded-xl text-content text-sm placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600 transition-all shadow-sm"
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-brand-600/25 active:scale-95 cursor-pointer mt-2 disabled:opacity-50"
        >
          <span>{loading ? t("Saqlanmoqda...", "Сақланмоқда...") : t("Parolni Saqlash", "Паролни Сақлаш")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
