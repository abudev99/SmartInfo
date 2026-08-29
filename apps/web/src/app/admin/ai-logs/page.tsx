"use client";

import React, { useEffect, useState } from 'react';
import { Bot, Sparkles, Filter, RefreshCw } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { AiLog } from '@smartinfo/db';

type AiLogWithUser = AiLog & { user?: { name: string } | null };

export default function AdminAiLogsPage() {
  const { t } = useScript();
  const [logs, setLogs] = useState<AiLogWithUser[]>([]);
  const [filterAction, setFilterAction] = useState('ALL');

  const loadLogs = () => {
    fetch('/api/admin/ai-logs')
      .then(res => res.json())
      .then(res => {
        if (res.ok) setLogs(res.data);
      });
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = logs.filter(l => filterAction === 'ALL' || l.action === filterAction);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("AI & Avtomatizatsiya Audit Jurnali", "AI & Автоматизация Аудит Журнали")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Sun'iy idrok generatsiyalari, avto-tarjima va Excel import amallari auditi.", "Сунъий идрок генерациялари, авто-таржима ва Excel импорт амаллари аудити.")}
          </p>
        </div>

        <button
          onClick={loadLogs}
          className="px-4 py-2.5 rounded-xl bg-surface border border-border hover:bg-panel text-content font-bold text-xs flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{t("Yangilash", "Янгилаш")}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['ALL', 'AI_GENERATE', 'AUTO_TRANSLATE', 'EXCEL_IMPORT'].map(act => (
          <button
            key={act}
            onClick={() => setFilterAction(act)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              filterAction === act
                ? 'bg-purple-600 text-white shadow-md'
                : 'bg-panel border border-border text-content-muted hover:text-content'
            }`}
          >
            {act === 'ALL' ? t("Barcha Amallar", "Барча Амаллар") : act}
          </button>
        ))}
      </div>

      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6">{t("Foydalanuvchi", "Фойдаланувчи")}</th>
              <th className="py-4 px-6">{t("Amal Turi", "Амал Тури")}</th>
              <th className="py-4 px-6">{t("Prompt / Tafsilot", "Промпт / Тафсилот")}</th>
              <th className="py-4 px-6">{t("Tokens", "Tokens")}</th>
              <th className="py-4 px-6 text-right">{t("Vaqt (ms)", "Вақт (ms)")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {filteredLogs.map(log => (
              <tr key={log.id} className="hover:bg-surface transition-colors">
                <td className="py-4 px-6 font-mono font-bold text-content-subtle">{log.id}</td>
                <td className="py-4 px-6 font-bold text-content">{log?.user?.name || "Noma'lum"}</td>
                <td className="py-4 px-6 font-mono font-bold">
                  <span className="px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-600">
                    {log.action}
                  </span>
                </td>
                <td className="py-4 px-6 text-content-muted max-w-xs truncate">{log.prompt}</td>
                <td className="py-4 px-6 font-mono font-bold text-content">{log.tokensUsed}</td>
                <td className="py-4 px-6 text-right font-mono font-bold text-emerald-600">
                  {log.durationMs} ms
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
