'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FolderOpen,
  Settings,
  CreditCard,
  Download,
  Bell,
  Search,
  LogOut,
  Sun,
  Moon,
  Sparkles
} from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { useScript } from '@/components/script-provider';
import type { PublicUser } from '@/lib/auth';

export default function CabinetShell({ user, children }: { user: PublicUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { script, toggleScript, t } = useScript();

  const navigation = [
    { name: t('Asosiy Ko\'rsatkichlar', 'Асосий Кўрсаткичлар'), href: '/cabinet', icon: LayoutDashboard },
    { name: t('Brend-Kit & Dizayn', 'Бренд-Кит & Дизайн'), href: '/cabinet/brand-kit', icon: FolderOpen },
    { name: t('Yuklanmalar', 'Юкланмалар'), href: '/cabinet/downloads', icon: Download },
    { name: t('To\'lovlar', 'Тўловлар'), href: '/cabinet/payments', icon: CreditCard },
    { name: t('Sozlamalar', 'Созламалар'), href: '/cabinet/settings', icon: Settings },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const initials = user.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-surface overflow-hidden font-sans text-content selection:bg-brand-500 selection:text-white">

      {/* Sidebar */}
      <aside className="w-[280px] bg-panel border-r border-border flex flex-col shrink-0 transition-all z-20">

        {/* Logo Area */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-border">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              S
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight leading-none">SmartInfo</span>
              <span className="text-[10px] text-brand-600 font-semibold tracking-wider uppercase mt-0.5">Kabinet</span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
          <div className="text-[11px] font-bold text-content-subtle uppercase tracking-wider mb-3 px-2">
            {t("Boshqaruv Paneli", "Бошқарув Панели")}
          </div>

          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20'
                    : 'text-content-muted hover:bg-surface hover:text-content'
                }`}
              >
                <item.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-content-subtle'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-border/60">
            <Link
              href="/editor"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md shadow-brand-600/20 transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>{t("Yangi Hujjat Yaratish", "Янги Ҳужжат Яратиш")}</span>
            </Link>
          </div>
        </div>

        {/* User Profile Area */}
        <div className="p-4 border-t border-border bg-surface/50">
          <div className="flex items-center gap-3 w-full p-2 rounded-xl border border-border bg-panel">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-purple-600 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-sm">
              {initials}
            </div>
            <div className="flex-1 overflow-hidden text-left">
              <div className="text-xs font-bold truncate">{user.name}</div>
              <div className="text-[10px] text-content-subtle truncate">{user.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">

        {/* Top Header Bar */}
        <header className="h-16 bg-panel border-b border-border flex items-center justify-between px-8 shrink-0">

          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-full max-w-md hidden md:block">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-content-subtle" />
              </div>
              <input
                type="text"
                placeholder={t("Loyiha yoki hujjatlarni qidirish...", "Лойиҳа ёки ҳужжатларни қидириш...")}
                className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-xl text-xs text-content placeholder:text-content-subtle focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">

            {/* Script Toggle */}
            <button
              onClick={toggleScript}
              className="flex items-center gap-1 bg-surface border border-border p-1 rounded-xl text-xs font-semibold text-content"
            >
              <span className={`px-2 py-1 rounded-lg ${script === 'latn' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>Lotin</span>
              <span className={`px-2 py-1 rounded-lg ${script === 'cyrl' ? 'bg-brand-600 text-white font-bold' : 'text-content-subtle'}`}>Кирилл</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-border bg-surface hover:bg-panel text-content transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            <button className="p-2 text-content-subtle hover:text-content hover:bg-surface rounded-xl border border-border transition-colors relative">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600 border-2 border-panel"></span>
            </button>

            <div className="h-5 w-px bg-border mx-1"></div>

            <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs font-bold text-content-muted hover:text-rose-600 hover:bg-rose-500/10 p-2 rounded-xl transition-colors">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t("Chiqish", "Чиқиш")}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto bg-surface p-6 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {children}
          </div>
        </div>

      </main>

    </div>
  );
}
