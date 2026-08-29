"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  CreditCard,
  FolderOpen,
  Bot,
  Plus
} from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { Payment, AiLog } from '@smartinfo/db';

type PaymentWithUser = Payment & { user?: { name: string } | null };
type AiLogWithUser = AiLog & { user?: { name: string } | null };

interface AdminStats {
  totalUsers: number;
  totalRevenue: number;
  activeProjects: number;
  totalAiActions: number;
  recentPayments: PaymentWithUser[];
  recentAiLogs: AiLogWithUser[];
}

export default function AdminDashboardPage() {
  const { t } = useScript();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/stats')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          setStats(res.data);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-content tracking-tight">
            {t("Admin Boshqaruv Analitikasi", "Админ Бошқарув Аналитикаси")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("SmartInfo platformasining umumiy tushum, foydalanuvchilar va tizim ko'rsatkichlari.", "SmartInfo платформасининг умумий тушум, фойдаланувчилар ва тизим кўрсаткичлари.")}
          </p>
        </div>

        <Link
          href="/admin/users"
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t("Yangi User Qo'shish", "Янги User Қўшиш")}</span>
        </Link>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

        {/* Total Users */}
        <div className="bg-panel rounded-3xl p-6 border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-brand-600/10 text-brand-600 border border-brand-600/20">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              +25.0%
            </span>
          </div>
          <div>
            <div className="text-3xl font-black text-content tracking-tight">
              {loading ? "..." : (stats?.totalUsers ?? 0)}
            </div>
            <div className="text-xs font-bold text-content-muted mt-1">
              {t("Jami Foydalanuvchilar", "Жами Фойдаланувчилар")}
            </div>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="bg-panel rounded-3xl p-6 border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <CreditCard className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              +18.4%
            </span>
          </div>
          <div>
            <div className="text-3xl font-black text-content tracking-tight">
              {loading ? "..." : `${(stats?.totalRevenue ?? 0).toLocaleString()} UZS`}
            </div>
            <div className="text-xs font-bold text-content-muted mt-1">
              {t("Jami Tushum (UZS)", "Жами Тушум (UZS)")}
            </div>
          </div>
        </div>

        {/* Active Projects */}
        <div className="bg-panel rounded-3xl p-6 border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-purple-600/10 text-purple-600 border border-purple-600/20">
              <FolderOpen className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-purple-600 bg-purple-500/10 px-2.5 py-1 rounded-full">
              Faol
            </span>
          </div>
          <div>
            <div className="text-3xl font-black text-content tracking-tight">
              {loading ? "..." : (stats?.activeProjects ?? 0)}
            </div>
            <div className="text-xs font-bold text-content-muted mt-1">
              {t("Faol Loyihalar", "Фаол Лойиҳалар")}
            </div>
          </div>
        </div>

        {/* AI Actions */}
        <div className="bg-panel rounded-3xl p-6 border border-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <Bot className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-500/10 px-2.5 py-1 rounded-full">
              API OK
            </span>
          </div>
          <div>
            <div className="text-3xl font-black text-content tracking-tight">
              {loading ? "..." : (stats?.totalAiActions ?? 0)}
            </div>
            <div className="text-xs font-bold text-content-muted mt-1">
              {t("AI va Avto-Tarjimalar", "AI ва Авто-Таржималар")}
            </div>
          </div>
        </div>

      </div>

      {/* Recent Payments Oversight */}
      <div className="bg-panel rounded-3xl border border-border shadow-sm overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h3 className="font-bold text-content text-base flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            <span>{t("So'nggi Tranzaksiyalar Logi", "Сўнгги Транзакциялар Логи")}</span>
          </h3>
          <Link href="/admin/payments" className="text-xs font-bold text-purple-600 hover:text-purple-700">
            {t("Barchasini Ko'rish", "Барчасини Кўриш")} &rarr;
          </Link>
        </div>

        <div className="space-y-3">
          {(stats?.recentPayments ?? [] as PaymentWithUser[]).map((pmt) => (
            <div key={pmt.id} className="p-3.5 rounded-2xl bg-surface border border-border flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-content">{pmt?.user?.name || "Noma'lum"}</div>
                <div className="text-[10px] text-content-subtle font-mono">{pmt.id} • {pmt.provider}</div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-emerald-600">+{pmt.amount.toLocaleString()} UZS</div>
                <span className="text-[10px] text-emerald-600 font-bold">✓ {pmt.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
