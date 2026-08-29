'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, CheckCircle2, AlertCircle, ArrowLeftRight } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import type { Payment } from '@smartinfo/db';

export default function PaymentsPage() {
  const { t } = useScript();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/payments')
      .then(r => r.json())
      .then(res => {
        if (res.ok) setPayments(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // There's no account-balance/subscription feature in this app — every
  // payment is a one-off per-project purchase made from the editor via
  // Payme/Click. Show the real total paid to date instead of a fabricated
  // "balance" figure and a top-up button that had nowhere to go.
  const totalPaid = payments
    .filter(p => p.status === 'Tugallangan')
    .reduce((sum, p) => sum + p.amount, 0);
  const lastPaidAt = payments
    .filter(p => p.status === 'Tugallangan')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]?.createdAt;

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1000px] animate-in fade-in duration-300">

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("To'lovlar", "Тўловлар")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Barcha tranzaksiyalar tarixi va hisob-fakturalar.", "Барча транзакциялар тарихи ва ҳисоб-фактуралар.")}
          </p>
        </div>

        <Link
          href="/qoliplar"
          className="h-11 px-6 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-xs rounded-2xl transition-all shadow-md shadow-brand-600/20 flex items-center justify-center gap-2"
        >
          <Sparkles size={16} />
          <span>{t("Yangi loyiha uchun qolip tanlash", "Янги лойиҳа учун қолип танлаш")}</span>
        </Link>
      </header>

      {/* Summary Card */}
      <div className="p-6 sm:p-8 bg-panel border border-border rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600"></div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <span className="text-xs font-bold text-content-subtle uppercase tracking-wider">
              {t("Jami To'langan", "Жами Тўланган")}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-content tracking-tight">{totalPaid.toLocaleString('uz-UZ')}</span>
              <span className="text-sm font-bold text-brand-600">UZS</span>
            </div>
          </div>

          <div className="text-xs space-y-1.5 text-content-muted sm:text-right">
            <div>{t("Oxirgi to'lov sanasi:", "Охирги тўлов санаси:")} <span className="font-bold text-content font-mono">{lastPaidAt ? new Date(lastPaidAt).toISOString().slice(0, 10) : '-'}</span></div>
            <div>{t("Jami tranzaksiyalar:", "Жами транзакциялар:")} <span className="font-bold text-brand-600">{payments.length}</span></div>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-content">
          {t("Tranzaksiyalar Tarixi", "Транзакциялар Тарихи")}
        </h2>

        <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
                <th className="py-4 px-6">ID</th>
                <th className="py-4 px-6">{t("Sana", "Сана")}</th>
                <th className="py-4 px-6">{t("Tavsif", "Тавсиф")}</th>
                <th className="py-4 px-6 text-right">{t("Summa", "Сумма")}</th>
                <th className="py-4 px-6 text-right">{t("Holat", "Ҳолат")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {loading ? (
                 [...Array(3)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="py-4 px-6">
                        <div className="h-4 bg-surface rounded animate-pulse" />
                      </td>
                    </tr>
                 ))
              ) : payments.length === 0 ? (
                 <tr>
                    <td colSpan={5} className="py-12 text-center text-content-muted">
                      {t("Hali tranzaksiyalar yo'q", "Ҳали транзакциялар йўқ")}
                    </td>
                 </tr>
              ) : payments.map(payment => {
                const isCompleted = payment.status === 'Tugallangan';
                const isPending = payment.status === 'Kutilmoqda';

                return (
                  <tr key={payment.id} className="hover:bg-surface transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-content-subtle">{payment.id.slice(0, 8)}</td>
                    <td className="py-4 px-6 font-mono text-content-muted">
                      {new Date(payment.createdAt).toISOString().split('T')[0]}
                    </td>
                    <td className="py-4 px-6 font-bold text-content">{payment.description}</td>
                    <td className="py-4 px-6 font-mono font-bold text-content text-right">
                      {payment.amount.toLocaleString('uz-UZ')} <span className="text-content-subtle">UZS</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${
                        isCompleted ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                        isPending ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
                        'bg-red-500/10 text-red-600 border border-red-500/20'
                      }`}>
                        {isCompleted ? <CheckCircle2 size={12} /> :
                         isPending ? <AlertCircle size={12} /> :
                         <ArrowLeftRight size={12} />}
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
