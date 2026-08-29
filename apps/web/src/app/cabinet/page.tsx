"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Users, FileText, CheckCircle, Clock, Sparkles, Edit3 } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import type { Project } from '@smartinfo/db';

export default function CabinetOverviewPage() {
  const { t } = useScript();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/projects')
      .then(res => res.json())
      .then(res => {
        if (res.ok) setProjects(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const completed = projects.filter(p => p.status === 'Tugallangan').length;
  const inProgress = projects.filter(p => p.status === 'Jarayonda').length;

  const stats = [
    { name: t('Jami Loyihalar', 'Жами Лойиҳалар'), value: String(projects.length), icon: FileText },
    { name: t('Tugallangan Hujjatlar', 'Тугалланган Ҳужжатлар'), value: String(completed), icon: CheckCircle },
    { name: t('Jarayondagi Loyihalar', 'Жараёндаги Лойиҳалар'), value: String(inProgress), icon: Clock },
    { name: t('Tashkilotlar', 'Ташкилотлар'), value: String(new Set(projects.map(p => p.client)).size), icon: Users },
  ];

  const statusLabel = (status: Project['status']) => {
    if (status === 'Tugallangan') return t('Tugallangan', 'Тугалланган');
    if (status === 'Jarayonda') return t('Jarayonda', 'Жараёнда');
    return t('Kutilmoqda', 'Кутилмоқда');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-content tracking-tight">
            {t("Asosiy Ko'rsatkichlar", "Асосий Кўрсаткичлар")}
          </h1>
          <p className="text-content-muted mt-1 text-xs sm:text-sm">
            {t("SmartInfo platformasidagi so'nggi ma'lumotlar va statistika.", "SmartInfo платформасидаги сўнгги маълумотлар ва статистика.")}
          </p>
        </div>

        <Link
          href="/editor"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-xs rounded-2xl transition-all shadow-md shadow-brand-600/20 active:scale-95"
        >
          <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>{t("Yangi Loyiha Yaratish", "Янги Лойиҳа Яратиш")}</span>
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-panel rounded-2xl p-5 border border-border shadow-sm hover:border-brand-500/50 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-surface rounded-xl border border-border">
                <stat.icon className="w-5 h-5 text-brand-600" />
              </div>
            </div>
            <div>
              <div className="text-3xl font-black text-content tracking-tight">{loading ? '...' : stat.value}</div>
              <div className="text-xs font-bold text-content-muted mt-1">{stat.name}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Data Table Section */}
      <div className="bg-panel rounded-3xl border border-border shadow-sm overflow-hidden flex flex-col">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-content">{t("So'nggi Loyihalar", "Сўнгги Лойиҳалар")}</h2>
            <p className="text-xs text-content-muted mt-0.5">{t("Yaqinda tahrirlangan va eksport qilingan hisobotlar", "Яқинда таҳрирланган ва экспорт қилинган ҳисоботлар")}</p>
          </div>

          <Link href="/editor" target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors flex items-center gap-1">
            <span>{t("Barchasini tahrirlash", "Барчасини таҳрирлаш")}</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-content-muted text-xs">{t("Yuklanmoqda...", "Юкланмоқда...")}</div>
          ) : projects.length === 0 ? (
            <div className="p-8 text-center text-content-muted text-xs">
              {t("Hozircha loyihalar yo'q. Yangi loyiha yarating.", "Ҳозирча лойиҳалар йўқ. Янги лойиҳа яратинг.")}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface border-b border-border text-[11px] uppercase tracking-wider text-content-subtle font-bold">
                  <th className="px-6 py-4">ID</th>
                  <th className="px-6 py-4">{t("Loyiha Nomi", "Лойиҳа Номи")}</th>
                  <th className="px-6 py-4">{t("Tashkilot / Mijoz", "Ташкилот / Мижоз")}</th>
                  <th className="px-6 py-4">{t("Sana", "Сана")}</th>
                  <th className="px-6 py-4">{t("Qiymat", "Қиймат")}</th>
                  <th className="px-6 py-4">{t("Holat", "Ҳолат")}</th>
                  <th className="px-6 py-4 text-right">{t("Harakatlar", "Ҳаракатлар")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-surface transition-colors group">
                    <td className="px-6 py-4 font-mono text-content-subtle font-bold">{project.id}</td>
                    <td className="px-6 py-4 font-bold text-content">{project.name}</td>
                    <td className="px-6 py-4 text-content-muted">{project.client}</td>
                    <td className="px-6 py-4 text-content-muted font-mono">{project.createdAt ? new Date(project.createdAt).toISOString().slice(0, 10) : ''}</td>
                    <td className="px-6 py-4 font-mono font-bold text-content">{project.amount.toLocaleString()} UZS</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold ${
                        project.status === 'Tugallangan'
                          ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                          : project.status === 'Jarayonda'
                          ? 'bg-brand-600/10 text-brand-600 border border-brand-600/20'
                          : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                      }`}>
                        {statusLabel(project.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/editor?project=${project.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-surface border border-border hover:bg-panel text-brand-600 transition-colors"
                          title={t("Tahrirlash", "Таҳрирлаш")}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
