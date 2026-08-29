"use client";
import React, { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { useScript } from '@/components/script-provider';

type AuditLog = {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: any;
  createdAt: string;
  admin?: { name: string } | null;
};

export default function AuditLogPage() {
  const { t } = useScript();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = () => {
    fetch('/api/admin/audit-log?skip=0&take=50')
      .then(r => r.json())
      .then(res => {
        if (res.ok) setLogs(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetchLogs(); }, []);

  const handleRefresh = () => {
    setLoading(true);
    fetchLogs();
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t('Audit Log', 'Аудит Лог')}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t('Barcha admin amallari tarixi', 'Барча админ амаллари тарихи')}
          </p>
        </div>
        <button onClick={handleRefresh} className="flex items-center gap-2 px-4 py-2 border border-border rounded-xl text-xs font-bold text-content-muted hover:border-brand-600 transition-all">
          <RefreshCw className="w-3.5 h-3.5" />
          {t('Yangilash', 'Янгилаш')}
        </button>
      </div>

      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">{t('Vaqt', 'Вақт')}</th>
              <th className="py-4 px-6">{t('Admin', 'Админ')}</th>
              <th className="py-4 px-6">{t('Amal', 'Амал')}</th>
              <th className="py-4 px-6">{t('Ob\'ekt', 'Объект')}</th>
              <th className="py-4 px-6">{t('ID', 'ID')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i}><td colSpan={5} className="py-4 px-6"><div className="h-4 bg-surface rounded animate-pulse" /></td></tr>
              ))
            ) : logs.length === 0 ? (
              <tr><td colSpan={5} className="py-12 text-center text-content-muted">{t('Hali amallar yo\'q', 'Ҳали амаллар йўқ')}</td></tr>
            ) : logs.map(log => (
              <tr key={log.id} className="hover:bg-surface transition-colors">
                <td className="py-4 px-6 font-mono text-content-muted">{new Date(log.createdAt).toLocaleString('uz-UZ')}</td>
                <td className="py-4 px-6 font-bold text-content">{log.admin?.name ?? log.adminId}</td>
                <td className="py-4 px-6">
                  <span className="px-2.5 py-1 rounded-md bg-brand-600/10 text-brand-600 font-bold text-[10px]">{log.action}</span>
                </td>
                <td className="py-4 px-6 text-content-muted">{log.targetType}</td>
                <td className="py-4 px-6 font-mono text-content-subtle">{log.targetId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
