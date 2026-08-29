'use client';

import React, { useState, useEffect } from 'react';
import { Save, AlertTriangle, Globe } from 'lucide-react';
import { useScript } from '@/components/script-provider';

export default function SettingsPage() {
  const { script, setScript, t } = useScript();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(res => {
        if (res.ok) {
          setName(res.data.name || '');
          setOrganization(res.data.organization || '');
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, organization })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setSaveError(data?.error?.message || t('Saqlashda xatolik yuz berdi', 'Сақлашда хатолик юз берди'));
      } else {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch {
      setSaveError(t('Tarmoq xatoligi yuz berdi', 'Тармоқ хатолиги юз берди'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/auth/me', { method: 'DELETE' });
      if (res.ok) {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = '/';
      } else {
        const data = await res.json().catch(() => null);
        setSaveError(data?.error?.message || t('Xatolik yuz berdi', 'Хатолик юз берди'));
        setShowDeleteDialog(false);
      }
    } catch {
      setSaveError(t('Tarmoq xatoligi yuz berdi', 'Тармоқ хатолиги юз берди'));
      setShowDeleteDialog(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col w-full max-w-[540px] space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-black text-content tracking-tight">
          {t("Hisob Sozlamalari", "Ҳисоб Созламалари")}
        </h1>
        <p className="text-xs text-content-muted mt-1">
          {t("Profil ma'lumotlari va interfeys sozlamalarini boshqaring.", "Профил маълумотлари ва интерфейс созламаларини бошқаринг.")}
        </p>
      </div>

      <div className="flex flex-col gap-8">
        {/* Personal Details */}
        <section className="bg-panel border border-border rounded-3xl p-6 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold text-content border-b border-border pb-3">
            {t("Shaxsiy Ma'lumotlar", "Шахсий Маълумотлар")}
          </h2>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-content-muted uppercase tracking-wider">
                {t("Ism va Familiya", "Исм ва Фамилия")}
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                disabled={loading}
                className="w-full py-2.5 px-3 bg-surface border border-border rounded-xl text-xs font-bold text-content outline-none focus:border-brand-600 disabled:opacity-50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-content-muted uppercase tracking-wider">
                {t("Tashkilot", "Ташкилот")}
              </label>
              <input
                type="text"
                value={organization}
                onChange={e => setOrganization(e.target.value)}
                disabled={loading}
                className="w-full py-2.5 px-3 bg-surface border border-border rounded-xl text-xs font-bold text-content outline-none focus:border-brand-600 disabled:opacity-50"
              />
            </div>

            {saveError && (
              <p className="text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
                {saveError}
              </p>
            )}
            {saveSuccess && (
              <p className="text-xs font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
                {t("Ma'lumotlar muvaffaqiyatli saqlandi!", "Маълумотлар муваффақиятли сақланди!")}
              </p>
            )}

            <button
              onClick={handleSave}
              disabled={loading || saving}
              className="py-2.5 px-5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-brand-600/20 flex items-center justify-center gap-2 disabled:opacity-50">
              <Save size={16} /> {saving ? t("Saqlanmoqda...", "Сақланмоқда...") : t("Saqlash", "Сақлаш")}
            </button>
          </div>
        </section>

        {/* Script & Language Selection */}
        <section className="bg-panel border border-border rounded-3xl p-6 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold text-content border-b border-border pb-3 flex items-center gap-2">
            <Globe size={16} className="text-brand-600" />
            {t("Interfeys Alifbosi (Script)", "Интерфейс Алифбоси (Script)")}
          </h2>

          <div className="space-y-2">
            <label className={`flex items-center gap-3 p-3.5 border rounded-2xl cursor-pointer transition-all ${script === 'latn' ? 'border-brand-600 bg-brand-600/5' : 'border-border bg-surface'}`}>
              <input
                type="radio"
                name="language"
                value="latn"
                checked={script === 'latn'}
                onChange={() => setScript('latn')}
                className="accent-brand-600"
              />
              <span className="text-xs font-bold text-content">O'zbekcha (Lotin alifbosi)</span>
            </label>

            <label className={`flex items-center gap-3 p-3.5 border rounded-2xl cursor-pointer transition-all ${script === 'cyrl' ? 'border-brand-600 bg-brand-600/5' : 'border-border bg-surface'}`}>
              <input
                type="radio"
                name="language"
                value="cyrl"
                checked={script === 'cyrl'}
                onChange={() => setScript('cyrl')}
                className="accent-brand-600"
              />
              <span className="text-xs font-bold text-content">Ўзбекча (Кирилл алифбоси)</span>
            </label>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="bg-panel border border-rose-500/20 rounded-3xl p-6 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold text-rose-600 border-b border-border pb-3 flex items-center gap-2">
            <AlertTriangle size={16} />
            {t("Hisobni o'chirish", "Ҳисобни ўчириш")}
          </h2>
          <p className="text-xs text-content-muted leading-relaxed">
            {t(
              "Hisobingizni o'chirish barcha loyihalar va shablonlarni yo'q qiladi. Bu amalni orqaga qaytarib bo'lmaydi.",
              "Ҳисобингизни ўчириш барча лойиҳалар ва шаблонларни йўқ қилади. Бу амални орқага қайтариб бўлмайди."
            )}
          </p>
          <button
            onClick={() => setShowDeleteDialog(true)}
            className="py-2.5 px-4 bg-rose-500/10 hover:bg-rose-500 text-rose-600 hover:text-white border border-rose-500/30 font-bold text-xs rounded-xl transition-all"
          >
            {t("Hisobni O'chirish", "Ҳисобни Ўчириш")}
          </button>
        </section>
      </div>

      {/* Delete Dialog Overlay */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-panel border border-border shadow-2xl rounded-3xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-content">{t("Hisobni o'chirishni tasdiqlang", "Ҳисобни ўчиришни тасдиқланг")}</h3>
            <p className="text-xs text-content-muted">
              {t("Iltimos, tasdiqlash uchun O'CHIRISH so'zini kiriting.", "Илтимос, тасдиқлаш учун O'CHIRISH сўзини киритинг.")}
            </p>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="O'CHIRISH"
              className="w-full py-2.5 px-3 bg-surface border border-border rounded-xl text-xs font-bold text-content uppercase outline-none focus:border-rose-600"
            />

            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => {
                  setShowDeleteDialog(false);
                  setDeleteConfirmText('');
                }}
                className="px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-content hover:bg-panel"
              >
                {t("Bekor qilish", "Бекор қилиш")}
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== "O'CHIRISH" || saving}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs disabled:opacity-50"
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
