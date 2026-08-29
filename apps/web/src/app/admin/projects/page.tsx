"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FolderOpen, Edit3, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { Project } from '@smartinfo/db';

export default function AdminProjectsPage() {
  const { t } = useScript();
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const loadProjects = () => {
    fetch('/api/admin/projects')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          setProjects(res.data);
          setError(null);
        } else {
          setError(res.error?.message || t('Loyihalarni yuklashda xatolik', 'Лойиҳаларни юклашда хатолик'));
        }
      })
      .catch(() => setError(t('Tarmoq xatoligi', 'Тармоқ хатолиги')));
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const extendWindow = async (id: string, hours: number) => {
    const res = await fetch('/api/admin/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, extendHours: hours })
    });
    if (res.ok) loadProjects();
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'Tugallangan' ? 'Jarayonda' : 'Tugallangan';
    const res = await fetch('/api/admin/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: nextStatus })
    });
    if (res.ok) loadProjects();
  };

  const deleteProject = async (id: string) => {
    const res = await fetch(`/api/admin/projects?id=${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setDeleteId(null);
      loadProjects();
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      <div>
        <h1 className="text-2xl font-black text-content tracking-tight">
          {t("Barcha Loyihalar Nazorati", "Барча Лойиҳалар Назорати")}
        </h1>
        <p className="text-xs text-content-muted mt-1">
          {t("Tizimdagi barcha foydalanuvchilar tomonidan yaratilgan loyihalar jurnali.", "Тизимдаги барча фойдаланувчилар томонидан яратилган лойиҳалар журнали.")}
        </p>
      </div>

      {error && (
        <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[850px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6">{t("Loyiha Nomi", "Лойиҳа Номи")}</th>
              <th className="py-4 px-6">{t("Mijoz / Tashkilot", "Мижоз / Ташкилот")}</th>
              <th className="py-4 px-6">{t("24-Soat Oyna", "24-Соат Ойна")}</th>
              <th className="py-4 px-6">{t("Qiymat (UZS)", "Қиймат (UZS)")}</th>
              <th className="py-4 px-6">{t("Holat", "Ҳолат")}</th>
              <th className="py-4 px-6 text-right">{t("Harakat", "Ҳаракат")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {projects.map(project => (
              <tr key={project.id} className="hover:bg-surface transition-colors">
                <td className="py-4 px-6 font-mono font-bold text-content-subtle">{project.id}</td>
                <td className="py-4 px-6 font-bold text-content flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-purple-600" />
                  <span>{project.name}</span>
                </td>
                <td className="py-4 px-6 font-medium text-content-muted">{project.client}</td>
                <td className="py-4 px-6 font-mono text-[10px]">
                  {project.editableUntil ? (
                    <span className="text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {new Date(project.editableUntil).toISOString().slice(0, 16).replace('T', ' ')}
                    </span>
                  ) : (
                    <span className="text-content-subtle">Cheksiz</span>
                  )}
                </td>
                <td className="py-4 px-6 font-mono font-bold text-content">{project.amount.toLocaleString()} UZS</td>
                <td className="py-4 px-6">
                  <button
                    onClick={() => toggleStatus(project.id, project.status)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                      project.status === 'Tugallangan'
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                        : 'bg-brand-600/10 text-brand-600 border-brand-600/20'
                    }`}
                  >
                    {project.status}
                  </button>
                </td>
                <td className="py-4 px-6 text-right space-x-2">
                  <button
                    onClick={() => extendWindow(project.id, 24)}
                    className="p-1.5 rounded-xl bg-purple-500/10 text-purple-600 hover:bg-purple-600 hover:text-white transition-colors"
                    title={t("+24 soat uzaytirish", "+24 соат узайтириш")}
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>

                  <Link
                    href={`/editor?project=${project.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-xl bg-surface border border-border hover:border-purple-600 text-purple-600 inline-flex items-center gap-1 font-bold text-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={() => setDeleteId(project.id)}
                    className="p-1.5 rounded-xl bg-surface border border-border text-content-subtle hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-content">
              {t("Loyihani o'chirishni tasdiqlang", "Лойиҳани ўчиришни тасдиқланг")}
            </h3>
            <p className="text-xs text-content-muted">
              {t("Bu amalni orqaga qaytarib bo'lmaydi.", "Бу амални орқага қайтариб бўлмайди.")}
            </p>
            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-content hover:bg-panel"
              >
                {t("Bekor qilish", "Бекор қилиш")}
              </button>
              <button
                onClick={() => deleteProject(deleteId)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs"
              >
                {t("O'chirish", "Ўчириш")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
