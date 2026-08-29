'use client';

import React, { useEffect, useState } from 'react';
import { Search, Download, FileText, Image as ImageIcon, Video, File } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import type { Project } from '@smartinfo/db';

export default function DownloadsPage() {
  const { t } = useScript();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/projects')
      .then(r => r.json())
      .then(res => {
        if (res.ok) setProjects(res.data.filter((p: Project) => p.paidAt));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8 w-full animate-in fade-in duration-300">

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("Yuklanmalar Tarmog'i", "Юкланмалар Тармоғи")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Eksport qilingan rasmiy PDF, SVG va fayllar ro'yxati.", "Экспорт қилинган расмий PDF, SVG ва файллар рўйхати.")}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-content-subtle" />
          <input
            type="text"
            placeholder={t("Fayllarni qidirish...", "Файлларни қидириш...")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-panel border border-border rounded-xl text-xs text-content outline-none focus:ring-2 focus:ring-brand-600/20"
          />
        </div>
      </header>

      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6">{t("Fayl Nomi", "Файл Номи")}</th>
              <th className="py-4 px-6">{t("Format", "Формат")}</th>
              <th className="py-4 px-6">{t("Qolip", "Қолип")}</th>
              <th className="py-4 px-6">{t("Sana", "Сана")}</th>
              <th className="py-4 px-6 text-right">{t("Harakat", "Ҳаракат")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {loading ? (
              [...Array(3)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={6} className="py-4 px-6">
                    <div className="h-4 bg-surface rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
               <tr>
                  <td colSpan={6} className="py-12 text-center text-content-muted">
                    {t("Hali to'liq yakunlangan hujjat yo'q", "Ҳали тўлиқ якунланган ҳужжат йўқ")}
                  </td>
               </tr>
            ) : filtered.map(file => {
              const FileIcon = file.format?.includes('PDF') ? FileText : ImageIcon;
              return (
                <tr key={file.id} className="hover:bg-surface transition-colors group">
                  <td className="py-4 px-6 font-mono font-bold text-content-subtle">{file.id.slice(0, 8)}</td>
                  <td className="py-4 px-6 font-bold text-content flex items-center gap-2">
                    <FileIcon className="w-4 h-4 text-brand-600" />
                    <span>{file.name}</span>
                  </td>
                  <td className="py-4 px-6 font-mono">
                    <span className="px-2.5 py-1 rounded-md bg-brand-600/10 text-brand-600 font-bold text-[10px]">
                      {file.format || 'Hujjat'}
                    </span>
                  </td>
                  <td className="py-4 px-6 font-mono text-content-muted">{file.templateSlug}</td>
                  <td className="py-4 px-6 font-mono text-content-muted">
                    {new Date(file.createdAt).toISOString().split('T')[0]}
                  </td>
                  <td className="py-4 px-6 text-right">
                    <a
                      href={`/api/projects/${file.id}/export?format=pdf`}
                      className="px-3.5 py-1.5 rounded-xl bg-surface border border-border hover:border-brand-600 text-brand-600 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t("Yuklash", "Юклаш")}</span>
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </div>
  );
}
