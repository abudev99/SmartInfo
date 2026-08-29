'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Layers,
  CreditCard,
  Sun,
  Moon,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { useScript } from '@/components/script-provider';
import type { PublicUser } from '@/lib/auth';

export default function AdminShell({ user, children }: { user: PublicUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { script, toggleScript, t } = useScript();

  const navigation = [
    { name: t('Boshqaruv Paneli', 'Бошқарув Панели'), href: '/admin', icon: LayoutDashboard },
    { name: t('Foydalanuvchilar', 'Фойдаланувчилар'), href: '/admin/users', icon: Users },
    { name: t('Qoliplar Boshqaruvi', 'Қолиплар Бошқаруви'), href: '/admin/templates', icon: Layers },
    { name: t('To\'lov Tranzaksiyalari', 'Тўлов Транзакциялари'), href: '/admin/payments', icon: CreditCard },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const initials = user.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="flex h-screen bg-surface overflow-hidden font-sans text-content selection:bg-brand-500 selection:text-white">

      {/* Admin Sidebar */}
      <aside className="w-[290px] bg-panel border-r border-border flex flex-col shrink-0 transition-all z-20">

        {/* Logo & Admin Badge */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-border">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-brand-600 flex items-center justify-center text-white font-black shadow-md shadow-purple-600/30 group-hover:scale-105 transition-transform">
              A
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight leading-none">SmartInfo</span>
              <span className="text-[10px] text-purple-600 font-bold tracking-widest uppercase mt-0.5">Admin Portal</span>
            </div>
          </Link>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
          <div className="text-[11px] font-bold text-content-subtle uppercase tracking-wider mb-3 px-2">
            {t("Tizim Admin Paneli", "Тизим Админ Панели")}
          </div>

          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20'
                    : 'text-content-muted hover:bg-surface hover:text-content'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-content-subtle'}`} />
                  <span>{item.name}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/80" />}
              </Link>
            );
          })}
        </div>

        {/* Admin Profile Area */}
        <div className="p-4 border-t border-border bg-surface/50">
          <div className="flex items-center gap-3 w-full p-2.5 rounded-xl border border-border bg-panel">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-black text-xs shrink-0 shadow-sm">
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
        <header className="h-16 bg-panel border-b border-border flex items-center justify-end px-8 shrink-0">

          <div className="flex items-center gap-3">

            {/* Script Toggle */}
            <button
              onClick={toggleScript}
              className="flex items-center gap-1 bg-surface border border-border p-1 rounded-xl text-xs font-semibold text-content"
            >
              <span className={`px-2 py-1 rounded-lg ${script === 'latn' ? 'bg-purple-600 text-white font-bold' : 'text-content-subtle'}`}>Lotin</span>
              <span className={`px-2 py-1 rounded-lg ${script === 'cyrl' ? 'bg-purple-600 text-white font-bold' : 'text-content-subtle'}`}>Кирилл</span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-border bg-surface hover:bg-panel text-content transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            <div className="h-5 w-px bg-border mx-1" />

            <button onClick={handleLogout} className="flex items-center gap-1.5 text-xs font-bold text-content-muted hover:text-rose-600 hover:bg-rose-500/10 p-2 rounded-xl transition-colors">
              <LogOut className="w-4 h-4" />
              <span>{t("Chiqish", "Чиқиш")}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-auto bg-surface p-6 sm:p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            {children}
          </div>
        </div>

      </main>

    </div>
  );
}
