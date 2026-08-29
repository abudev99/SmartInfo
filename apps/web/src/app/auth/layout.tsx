'use client';

import React from 'react';
import Link from 'next/link';
import { Hexagon, Layers, ShieldCheck, Zap, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { useScript } from '@/components/script-provider';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const { script, toggleScript, t } = useScript();

  return (
    <div className="flex min-h-screen bg-surface font-sans text-content selection:bg-brand-500 selection:text-white">

      {/* Left Side - Visual & Branding Panel */}
      <div className="hidden lg:flex w-1/2 flex-col justify-between p-12 relative overflow-hidden bg-panel border-r border-border">
        {/* Glow Blobs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header Branding */}
        <div className="relative z-10 space-y-12">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-lg shadow-brand-500/30 group-hover:scale-105 transition-transform">
                S
              </div>
              <span className="text-2xl font-black tracking-tight text-content">SmartInfo</span>
            </Link>

            <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-content-muted hover:text-content transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span>{t("Bosh sahifaga qaytish", "Бош саҳифага қайтиш")}</span>
            </Link>
          </div>

          {/* Headline & Description */}
          <div className="space-y-4 max-w-lg">
            <h1 className="text-4xl lg:text-5xl font-black tracking-tight leading-tight">
              {t("Ma'lumotlar bilan ishlashni", "Ҳисоботлар Билан Ишлашни")} <br />
              <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                {t("Zamonaviy bosqichga olib chiqing", "Янги Босқичга Олиб Чиқинг")}
              </span>
            </h1>

            <p className="text-content-muted text-base leading-relaxed">
              {t(
                "O'zbekiston vazirliklari, banklar va korxonalar uchun sun'iy idrok, Excel/Word integratsiyasi hamda 1-bosishda tarjima tizimi.",
                "Ўзбекистон вазирликлари, банклар ва корхоналар учун сунъий идрок, Excel/Word интеграцияси ҳамда 1-босишда таржима тизими."
              )}
            </p>
          </div>

          {/* Trust Value Cards */}
          <div className="space-y-4 pt-4">
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-surface border border-border/70 hover:border-brand-500/50 transition-colors w-fit">
              <div className="p-2.5 rounded-xl bg-brand-600/10 text-brand-600">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-content text-sm mb-0.5">
                  {t("Tezkor Avtomatlashtirish", "Тезкор Автоматлаштириш")}
                </h3>
                <p className="text-content-muted text-xs">
                  {t("Excel va Word fayllarini bir klikda shablonga o'tkazing.", "Excel ва Word файлларини бир кликда шаблонга ўтказинг.")}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 rounded-2xl bg-surface border border-border/70 hover:border-emerald-500/50 transition-colors w-fit">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-content text-sm mb-0.5">
                  {t("Yuqori Davlat Standarti", "Юқори Давлат Стандарти")}
                </h3>
                <p className="text-content-muted text-xs">
                  {t("Rasmiy hisobotlar uchun 100% sifatli namunalar.", "Расмий ҳисоботлар учун 100% Vector SVG ва 300 DPI сифат.")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="relative z-10 text-xs text-content-subtle pt-8">
          © {new Date().getFullYear()} SmartInfo SaaS Enterprise.
        </div>
      </div>

      {/* Right Side - Form Container */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-12 lg:p-20 bg-surface">

        {/* Top Controls Bar */}
        <div className="flex justify-between items-center mb-8">
          <Link href="/" className="lg:hidden flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-black text-sm">S</span>
            <span className="font-black text-content text-lg">SmartInfo</span>
          </Link>

          <div className="flex items-center gap-2.5 ml-auto">
            {/* Script Toggle */}
            <button
              onClick={toggleScript}
              className="flex items-center gap-1 bg-panel border border-border p-1 rounded-xl text-xs font-semibold text-content"
            >
              <span className={`px-2 py-1 rounded-lg ${script === 'latn' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>Lotin</span>
              <span className={`px-2 py-1 rounded-lg ${script === 'cyrl' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>Кирилл</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-border bg-panel hover:bg-surface text-content transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>
          </div>
        </div>

        {/* Form Slot */}
        <div className="w-full max-w-[420px] mx-auto flex-1 flex flex-col justify-center py-6">
          {children}
        </div>

        {/* Bottom Back link */}
        <div className="text-center pt-6 text-xs text-content-subtle">
          <Link href="/" className="hover:text-brand-600 transition-colors">
            {t("← Bosh sahifaga qaytish", "← Бош саҳифага қайтиш")}
          </Link>
        </div>

      </div>

    </div>
  );
}
