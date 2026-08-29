"use client";

import React, { useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, Plus, ArrowLeftRight, X } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { Prisma, Project } from '@smartinfo/db';

type PaymentWithUser = Prisma.PaymentGetPayload<{ include: { user: true } }>;

export default function AdminPaymentsPage() {
  const { t } = useScript();
  const [payments, setPayments] = useState<PaymentWithUser[]>([]);
  const [pendingProjects, setPendingProjects] = useState<Project[]>([]);
  const [refundId, setRefundId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [provider, setProvider] = useState<'PAYME' | 'CLICK' | 'BANK'>('BANK');
  const [description, setDescription] = useState('Shartnoma asosida to\'lov');
  const [formError, setFormError] = useState<string | null>(null);

  const loadPayments = () => {
    fetch('/api/admin/payments')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          setPayments(res.data);
          setError(null);
        } else {
          setError(res.error?.message || t("To'lovlarni yuklashda xatolik", "Тўловларни юклашда хатолик"));
        }
      })
      .catch(() => setError(t('Tarmoq xatoligi', 'Тармоқ хатолиги')));
  };

  const loadPendingProjects = () => {
    fetch('/api/admin/projects')
      .then(res => res.json())
      .then(res => {
        if (res.ok) setPendingProjects((res.data as Project[]).filter((p: Project) => !p.paidAt));
      })
      .catch(() => setError(t('Tarmoq xatoligi', 'Тармоқ хатолиги')));
  };

  useEffect(() => {
    loadPayments();
    loadPendingProjects();
  }, []);

  const refundPayment = async (id: string) => {
    const res = await fetch('/api/admin/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId: id, status: 'Qaytarilgan' })
    });
    if (res.ok) {
      setRefundId(null);
      loadPayments();
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, provider, description })
      });
      const data = await res.json();
      if (data.ok) {
        setShowModal(false);
        setProjectId('');
        setDescription('');
        loadPayments();
        loadPendingProjects();
      } else {
        setFormError(data.error?.message || t('Xatolik yuz berdi', 'Хатолик юз берди'));
      }
    } catch {
      setFormError(t('Tarmoq xatoligi', 'Тармоқ хатолиги'));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("To'lovlar va Tranzaksiyalar Logi", "Тўловлар ва Транзакциялар Логи")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Payme, Click va Bank o'tkazmalari bo'yicha barcha tushumlar.", "Payme, Click ва Банк ўтказмалари бўйича барча тушумлар.")}
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t("Yangi To'lov Kiritish", "Янги Тўлов Киритиш")}</span>
        </button>
      </div>

      {error && (
        <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-4 py-3">
          {error}
        </p>
      )}

      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6">{t("Foydalanuvchi", "Фойдаланувчи")}</th>
              <th className="py-4 px-6">{t("To'lov Tizimi", "Тўлов Тизими")}</th>
              <th className="py-4 px-6">{t("Summa", "Сумма")}</th>
              <th className="py-4 px-6">{t("Tavsif", "Тавсиф")}</th>
              <th className="py-4 px-6 text-right">{t("Holat / Harakat", "Ҳолат / Ҳаракат")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {payments.map(payment => (
              <tr key={payment.id} className="hover:bg-surface transition-colors">
                <td className="py-4 px-6 font-mono font-bold text-content-subtle">{payment.id}</td>
                <td className="py-4 px-6 font-bold text-content">{payment?.user?.name || "Noma'lum"}</td>
                <td className="py-4 px-6 font-mono font-bold">
                  <span className="px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-600">
                    {payment.provider}
                  </span>
                </td>
                <td className="py-4 px-6 font-mono font-bold text-emerald-600">
                  +{payment.amount.toLocaleString()} UZS
                </td>
                <td className="py-4 px-6 text-content-muted">{payment.description}</td>
                <td className="py-4 px-6 text-right space-x-2">
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold border ${
                    payment.status === 'Tugallangan'
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                  }`}>
                    <CheckCircle2 size={12} />
                    {payment.status}
                  </span>

                  {payment.status === 'Tugallangan' && (
                    <button
                      onClick={() => setRefundId(payment.id)}
                      className="px-2.5 py-1 rounded-xl bg-surface border border-border text-amber-600 hover:bg-amber-500/10 font-bold text-[10px]"
                      title={t("To'lovni qaytarish", "Тўловни қайтариш")}
                    >
                      {t("Qaytarish", "Қайтариш")}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-panel border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="font-bold text-content text-base">{t("Yangi To'lov Kiritish", "Янги Тўлов Киритиш")}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-content-subtle hover:text-content">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPayment} className="space-y-3 text-xs">
              {formError && (
                <p className="text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2 font-bold">
                  {formError}
                </p>
              )}
              <div>
                <label className="font-bold text-content-muted block mb-1">{t("To'lanmagan Loyiha", "Тўланмаган Лойиҳа")}</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                >
                  <option value="" disabled>{t("Loyihani tanlang...", "Лойиҳани танланг...")}</option>
                  {pendingProjects.map(p => (
                    <option key={p.id} value={p.id}>{p.name} — {p.amount.toLocaleString()} UZS</option>
                  ))}
                </select>
                {pendingProjects.length === 0 && (
                  <p className="text-content-subtle mt-1">{t("Hozircha to'lanmagan loyihalar yo'q.", "Ҳозирча тўланмаган лойиҳалар йўқ.")}</p>
                )}
              </div>

              <div>
                <label className="font-bold text-content-muted block mb-1">{t("To'lov Provayderi", "Тўлов Провайдери")}</label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as 'PAYME' | 'CLICK' | 'BANK')}
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                >
                  <option value="BANK">BANK (Shartnoma)</option>
                  <option value="PAYME">PAYME</option>
                  <option value="CLICK">CLICK</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-muted block mb-1">{t("Tavsif", "Тавсиф")}</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-surface border border-border font-bold text-content"
                >
                  {t("Bekor qilish", "Бекор қилиш")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold shadow-md shadow-purple-600/20"
                >
                  {t("Kiritish", "Киритиш")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Confirmation Dialog */}
      {refundId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-content">
              {t("To'lovni qaytarishni tasdiqlang", "Тўловни қайтаришни тасдиқланг")}
            </h3>
            <p className="text-xs text-content-muted">
              {t("Bu amalni orqaga qaytarib bo'lmaydi.", "Бу амални орқага қайтариб бўлмайди.")}
            </p>
            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setRefundId(null)}
                className="px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-content hover:bg-panel"
              >
                {t("Bekor qilish", "Бекор қилиш")}
              </button>
              <button
                onClick={() => refundPayment(refundId)}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs"
              >
                {t("Qaytarish", "Қайтариш")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
