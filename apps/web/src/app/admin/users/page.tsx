"use client";

import React, { useEffect, useState } from 'react';
import { Users, Search, Plus, Shield, ShieldCheck, UserX, UserCheck, X, Trash2 } from 'lucide-react';
import { useScript } from '@/components/script-provider';
import { User } from '@smartinfo/db';

export default function AdminUsersPage() {
  const { t } = useScript();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [resetPasswordResult, setResetPasswordResult] = useState<{ userId: string; password: string } | null>(null);

  // New user modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER');

  const loadUsers = () => {
    fetch('/api/admin/users')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          setUsers(res.data);
          setError(null);
        } else {
          setError(res.error?.message || t('Foydalanuvchilarni yuklashda xatolik', 'Фойдаланувчиларни юклашда хатолик'));
        }
      })
      .catch(() => setError(t('Tarmoq xatoligi', 'Тармоқ хатолиги')));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const toggleStatus = async (user: User) => {
    const nextStatus = user.status === 'FAOL' ? 'BLOKLANGAN' : 'FAOL';
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, status: nextStatus })
    });
    if (res.ok) loadUsers();
  };

  const toggleRole = async (user: User) => {
    const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, role: nextRole })
    });
    if (res.ok) loadUsers();
  };

  const deleteUser = async (userId: string) => {
    const res = await fetch(`/api/admin/users?userId=${userId}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setDeleteId(null);
      loadUsers();
    }
  };

  const handleResetPassword = async (userId: string) => {
    const res = await fetch(`/api/admin/users/${userId}/reset-password`, {
      method: 'POST'
    });
    const data = await res.json();
    if (data.ok) {
      setResetPasswordResult({ userId, password: data.data.password });
    } else {
      setError(data.error?.message || t('Xatolik yuz berdi', 'Хатолик юз берди'));
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, organization, role })
    });
    if (res.ok) {
      setShowModal(false);
      setName('');
      setEmail('');
      setOrganization('');
      loadUsers();
    }
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.organization.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-content tracking-tight">
            {t("Foydalanuvchilar Boshqaruvi", "Фойдаланувчилар Бошқаруви")}
          </h1>
          <p className="text-xs text-content-muted mt-1">
            {t("Tizimdagi barcha foydalanuvchilar, rollar va kirish huquqlari.", "Тизимдаги барча фойдаланувчилар, роллар ва кириш ҳуқуқлари.")}
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-purple-600/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{t("Yangi Foydalanuvchi Qo'shish", "Янги Фойдаланувчи Қўшиш")}</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="bg-panel p-4 rounded-2xl border border-border flex items-center justify-between shadow-sm">
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-content-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Ism, email yoki tashkilot bo'yicha qidirish...", "Исм, email ёки ташкилот бўйича қидириш...")}
            className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-xl text-xs text-content outline-none focus:border-purple-600"
          />
        </div>

        <span className="text-xs font-mono font-bold text-content-subtle">
          Jami: {filteredUsers.length} ta
        </span>
      </div>

      {error && (
        <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-2xl px-4 py-3">
          {error}
        </p>
      )}

      {/* Users Table */}
      <div className="w-full overflow-x-auto border border-border rounded-3xl bg-panel shadow-sm">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="border-b border-border bg-surface text-[11px] font-bold text-content-subtle uppercase tracking-wider">
              <th className="py-4 px-6">ID</th>
              <th className="py-4 px-6">{t("Foydalanuvchi", "Фойдаланувчи")}</th>
              <th className="py-4 px-6">{t("Tashkilot", "Ташкилот")}</th>
              <th className="py-4 px-6">{t("Rol", "Рол")}</th>
              <th className="py-4 px-6">{t("Holat", "Ҳолат")}</th>
              <th className="py-4 px-6 text-right">{t("Harakatlar", "Ҳаракатлар")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {filteredUsers.map(user => (
              <tr key={user.id} className="hover:bg-surface transition-colors">
                <td className="py-4 px-6 font-mono font-bold text-content-subtle">{user.id}</td>
                <td className="py-4 px-6">
                  <div className="font-bold text-content">{user.name}</div>
                  <div className="text-[10px] text-content-subtle font-mono">{user.email}</div>
                </td>
                <td className="py-4 px-6 font-semibold text-content-muted">{user.organization}</td>
                <td className="py-4 px-6">
                  <button
                    onClick={() => toggleRole(user)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                      user.role === 'ADMIN'
                        ? 'bg-purple-500/10 text-purple-600 border-purple-500/20'
                        : 'bg-surface text-content-muted border-border'
                    }`}
                  >
                    {user.role}
                  </button>
                </td>
                <td className="py-4 px-6">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                    user.status === 'FAOL'
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                  }`}>
                    {user.status}
                  </span>
                </td>
                <td className="py-4 px-6 text-right space-x-2">
                  <button
                    onClick={() => toggleStatus(user)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                      user.status === 'FAOL'
                        ? 'bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white'
                        : 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white'
                    }`}
                  >
                    {user.status === 'FAOL' ? t("Bloklash", "Блоклаш") : t("Faollashtirish", "Фаоллаштириш")}
                  </button>

                  <button
                    onClick={() => handleResetPassword(user.id)}
                    className="p-1.5 rounded-xl bg-surface border border-border text-content-subtle hover:text-amber-600 transition-colors"
                    title={t("Parolni tiklash", "Паролни тиклаш")}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setDeleteId(user.id)}
                    className="p-1.5 rounded-xl bg-surface border border-border text-content-subtle hover:text-rose-600 transition-colors"
                    title={t("O'chirish", "Ўчириш")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-panel border border-border rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="font-bold text-content text-base">{t("Yangi Foydalanuvchi Yaratish", "Янги Фойдаланувчи Яратиш")}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-content-subtle hover:text-content">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-content-muted block mb-1">{t("Ism va Familiya", "Исм ва Фамилия")}</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alisher Navoiy"
                  required
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="font-bold text-content-muted block mb-1">{t("Elektron Pochta", "Электрон Почта")}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@smartinfo.uz"
                  required
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="font-bold text-content-muted block mb-1">{t("Tashkilot Nomi", "Ташкилот Номи")}</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Vazirlik / Bank"
                  required
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="font-bold text-content-muted block mb-1">{t("Rol", "Рол")}</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}
                  className="w-full p-2.5 rounded-xl border border-border bg-surface text-content font-bold outline-none focus:border-purple-600"
                >
                  <option value="USER">USER (Foydalanuvchi)</option>
                  <option value="ADMIN">ADMIN (Administrator)</option>
                </select>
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
                  {t("Qo'shish", "Қўшиш")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-content">
              {t("Foydalanuvchini o'chirishni tasdiqlang", "Фойдаланувчини ўчиришни тасдиқланг")}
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
                onClick={() => deleteUser(deleteId)}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs"
              >
                {t("O'chirish", "Ўчириш")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Result Dialog */}
      {resetPasswordResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-base font-bold text-content">
              {t("Yangi Parol", "Янги Парол")}
            </h3>
            <p className="text-xs text-content-muted">
              {t("Iltimos, bu parolni saqlab oling — qayta ko'rsatilmaydi!", "Илтимос, бу паролни сақлаб олинг — қайта кўрсатилмайди!")}
            </p>
            <div className="bg-surface border border-border rounded-xl px-4 py-3 font-mono text-sm font-bold text-content tracking-wider">
              {resetPasswordResult.password}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setResetPasswordResult(null)}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs"
              >
                {t("Yopish", "Ёпиш")}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
