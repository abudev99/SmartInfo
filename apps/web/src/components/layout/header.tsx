"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun, Menu, X, ArrowRight, Sparkles, Layers, UserCheck } from "lucide-react";
import { useState, useEffect, useSyncExternalStore } from "react";
import { useTheme } from "@/components/theme-provider";
import { useScript } from "@/components/script-provider";

const emptySubscribe = () => () => {};
function useHydrated() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { script, toggleScript, t } = useScript();
  const mounted = useHydrated();
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        if (data.ok) setUser(data.data);
        setSessionLoading(false);
      })
      .catch(() => setSessionLoading(false));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  return (
    <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-panel/90 backdrop-blur-xl border-b border-border shadow-lg shadow-black/5' : 'bg-surface/80 backdrop-blur-md border-b border-border/50'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">

          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link href="/" className="font-bold text-xl md:text-2xl tracking-tight text-content flex items-center gap-2.5 group">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white font-extrabold shadow-md shadow-brand-600/30 group-hover:scale-105 transition-transform duration-200">
                S
              </span>
              <div className="flex flex-col">
                <span className="leading-none text-content font-black tracking-tight">SmartInfo</span>
                <span className="text-[10px] font-medium text-brand-600 dark:text-brand-400 tracking-widest uppercase mt-0.5">SaaS Platform</span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1.5 bg-panel/60 p-1.5 rounded-full border border-border/60">
              <Link
                href="/qoliplar"
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${pathname.startsWith('/qoliplar') ? 'bg-brand-600 text-white shadow-sm' : 'text-content-muted hover:text-content hover:bg-surface'}`}
              >
                {t("Qoliplar", "Қолиплар")}
              </Link>
              <Link
                href="/#xususiyatlar"
                className="px-4 py-1.5 rounded-full text-xs font-semibold text-content-muted hover:text-content hover:bg-surface transition-all"
              >
                {t("Imkoniyatlar", "Имкониятлар")}
              </Link>
              <Link
                href="/#ai-yordamchi"
                className="px-4 py-1.5 rounded-full text-xs font-semibold text-content-muted hover:text-content hover:bg-surface transition-all flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
                {t("AI Yordamchi", "AI ёрдамчи")}
              </Link>
              <Link
                href="/cabinet"
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${pathname.startsWith('/cabinet') ? 'bg-brand-600 text-white shadow-sm' : 'text-content-muted hover:text-content hover:bg-surface'}`}
              >
                {t("Kabinet", "Кабинет")}
              </Link>
              {user?.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${pathname.startsWith('/admin') ? 'bg-purple-600 text-white shadow-sm' : 'text-purple-600 font-bold hover:bg-purple-500/10'}`}
                >
                  {t("Admin Panel", "Админ Панель")}
                </Link>
              )}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {/* Script Toggle Button */}
            {mounted && (
              <button
                onClick={toggleScript}
                className="flex items-center gap-1 bg-panel border border-border hover:border-brand-500/50 p-1 rounded-xl text-xs font-semibold text-content transition-all shadow-sm active:scale-95"
                title={script === 'latn' ? "Kirill alifbosiga o'tish" : "Lotin alifbosiga o'tish"}
              >
                <span className={`px-2 py-1 rounded-lg transition-all ${script === 'latn' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>
                  Lotin
                </span>
                <span className={`px-2 py-1 rounded-lg transition-all ${script === 'cyrl' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>
                  Кирилл
                </span>
              </button>
            )}

            {/* Dark / Day Mode Toggle */}
            {mounted && (
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl border border-border bg-panel hover:bg-surface text-content transition-all shadow-sm active:scale-95 flex items-center justify-center"
                aria-label="Rejimni o'zgartirish"
                title={theme === 'dark' ? "Kungi rejimga o'tish" : "Tungi rejimga o'tish"}
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400 fill-amber-400/20 animate-spin-slow" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-600 fill-indigo-600/10" />
                )}
              </button>
            )}

            {/* Auth Buttons */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border">
              {sessionLoading ? (
                <div className="h-8 w-24 bg-surface rounded-xl animate-pulse"></div>
              ) : user ? (
                <>
                  <span className="text-xs font-bold text-content mr-2">{user.name}</span>
                  {user.role === 'ADMIN' ? (
                    <Link href="/admin" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-700">Admin</Link>
                  ) : (
                    <Link href="/cabinet" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-600 text-white hover:bg-brand-700">Kabinet</Link>
                  )}
                  <button onClick={handleLogout} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface border border-border text-content hover:bg-panel">
                    Chiqish
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/kirish"
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-content hover:bg-surface border border-transparent hover:border-border transition-all flex items-center gap-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-brand-600" />
                    {t("Kirish", "Кириш")}
                  </Link>

                  <Link
                    href="/auth/royxat"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-brand-600 to-indigo-600 text-white hover:from-brand-700 hover:to-indigo-700 transition-all flex items-center gap-1.5 shadow-md shadow-brand-600/20 active:scale-95"
                  >
                    <span>{t("Boshlash", "Бошлаш")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              className="lg:hidden p-2.5 rounded-xl border border-border bg-panel text-content hover:bg-surface transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menyu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Signature CMYK Line Accent */}
      <div className="h-[2px] w-full flex opacity-70">
        <div className="flex-1 bg-cyan-500" />
        <div className="flex-1 bg-pink-500" />
        <div className="flex-1 bg-amber-400" />
        <div className="flex-1 bg-slate-900 dark:bg-slate-100" />
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-panel/95 backdrop-blur-2xl border-b border-border shadow-2xl animate-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-6 space-y-3 flex flex-col">
            <Link
              href="/qoliplar"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-content hover:bg-surface flex items-center gap-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Layers className="w-4 h-4 text-brand-600" />
              {t("Qoliplar katalogi", "Қолиплар каталоги")}
            </Link>
            <Link
              href="/#xususiyatlar"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-content hover:bg-surface"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t("Imkoniyatlar", "Имкониятлар")}
            </Link>
            <Link
              href="/#ai-yordamchi"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-content hover:bg-surface flex items-center gap-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              {t("Sun'iy Idrok Yordamchisi", "Сунъий Идрок ёрдамчиси")}
            </Link>
            <Link
              href="/cabinet"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-content hover:bg-surface"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t("Shaxsiy kabinet", "Шахсий кабинет")}
            </Link>

            <div className="h-px bg-border my-2" />

            <div className="grid grid-cols-2 gap-3 pt-1">
              {sessionLoading ? null : user ? (
                <>
                  <Link
                    href={user.role === 'ADMIN' ? "/admin" : "/cabinet"}
                    className="py-3 px-4 rounded-xl bg-brand-600 text-center text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {user.role === 'ADMIN' ? "Admin" : "Kabinet"}
                  </Link>
                  <button
                    onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                    className="py-3 px-4 rounded-xl border border-border bg-surface text-center text-sm font-semibold text-content hover:bg-panel transition-colors"
                  >
                    Chiqish
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/kirish"
                    className="py-3 px-4 rounded-xl border border-border bg-surface text-center text-sm font-semibold text-content hover:bg-panel transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t("Kirish", "Кириш")}
                  </Link>
                  <Link
                    href="/auth/royxat"
                    className="py-3 px-4 rounded-xl bg-brand-600 text-center text-sm font-semibold text-white hover:bg-brand-700 transition-colors shadow-md shadow-brand-600/20"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {t("Ro'yxatdan o'tish", "Рўйхатдан ўтиш")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
