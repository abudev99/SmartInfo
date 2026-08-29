"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, FileText, Check, Download, Share2, ShieldCheck } from "lucide-react";
import React, { use, useEffect, useState } from "react";
import { useScript } from "@/components/script-provider";
import { useRouter } from "next/navigation";
import type { Template } from '@smartinfo/db';

export default function TemplateDetail({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { t, script } = useScript();
  const slug = resolvedParams.slug;

  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    setTimeout(() => setNotice(null), 4000);
  };

  const handleCreateProject = async () => {
    if (!template) return;
    setCreating(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateSlug: template.slug })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error?.message || 'Loyihani yaratishda xatolik');
      window.open(`/editor?project=${data.data.id}`, '_blank', 'noopener,noreferrer');
      setCreating(false);
    } catch (err: any) {
      showNotice('error', err.message);
      setCreating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href);
    showNotice('success', t("Nusxa olindi!", "Нусха олинди!"));
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: script === 'cyrl' ? template?.titleCyrl : template?.title,
        url: window.location.href
      }).catch(console.error);
    } else {
      copyToClipboard();
    }
  };

  useEffect(() => {
    fetch('/api/templates')
      .then(res => res.json())
      .then(res => {
        if (res.ok) {
          const found = (res.data as Template[]).find(tpl => tpl.slug === slug) || null;
          setTemplate(found);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="py-24 text-center text-content-muted text-sm">
        {t("Yuklanmoqda...", "Юкланмоқда...")}
      </div>
    );
  }

  if (!template) {
    return (
      <div className="py-24 max-w-2xl mx-auto px-4 text-center space-y-4">
        <h1 className="text-2xl font-black text-content">
          {t("Shablon topilmadi", "Шаблон топилмади")}
        </h1>
        <Link href="/qoliplar" className="inline-flex items-center gap-2 text-brand-600 font-bold text-sm">
          <ArrowLeft className="w-4 h-4" />
          {t("Qoliplar katalogiga qaytish", "Қолиплар каталогига қайтиш")}
        </Link>
      </div>
    );
  }

  const title = script === 'cyrl' ? template.titleCyrl : template.title;
  const description = script === 'cyrl' ? template.descriptionCyrl : template.description;
  const category = script === 'cyrl' ? template.categoryCyrl : template.category;

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

      {/* Back Link */}
      <div>
        <Link
          href="/qoliplar"
          className="inline-flex items-center gap-2 text-content-muted hover:text-content text-xs font-bold transition-colors hover:-translate-x-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("Qoliplar katalogiga qaytish", "Қолиплар каталогига қайтиш")}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

        {/* Left Canvas Preview Area */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-panel border border-border rounded-3xl p-6 sm:p-12 min-h-[550px] flex flex-col justify-between shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600"></div>

            <div className="flex items-center justify-between border-b border-border pb-4 mb-8">
              <div className="flex items-center gap-3 text-content-muted">
                <FileText className="w-5 h-5 text-brand-600" />
                <span className="font-mono text-xs uppercase tracking-wider">{template.slug}.svg</span>
              </div>
              <span className="text-[11px] font-bold font-mono bg-brand-600/10 text-brand-600 px-3 py-1 rounded-full">
                {template.format}
              </span>
            </div>

            {/* Visual Template Wireframe Preview */}
            <div className="flex-1 space-y-6 max-w-2xl bg-surface p-8 rounded-xl border border-border">
              <div className="h-8 w-3/4 bg-brand-600/20 rounded-lg animate-pulse"></div>

              <div className="space-y-3">
                <div className="h-3 w-full bg-content/10 rounded"></div>
                <div className="h-3 w-full bg-content/10 rounded"></div>
                <div className="h-3 w-5/6 bg-content/10 rounded"></div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4">
                <div className="h-20 bg-panel rounded-xl border border-border p-3 flex flex-col justify-between">
                  <div className="h-3 w-1/2 bg-brand-600/30 rounded"></div>
                  <div className="text-xl font-bold text-brand-600">+18.4%</div>
                </div>
                <div className="h-20 bg-panel rounded-xl border border-border p-3 flex flex-col justify-between">
                  <div className="h-3 w-1/2 bg-emerald-600/30 rounded"></div>
                  <div className="text-xl font-bold text-emerald-600">1.2 mlrd</div>
                </div>
                <div className="h-20 bg-panel rounded-xl border border-border p-3 flex flex-col justify-between">
                  <div className="h-3 w-1/2 bg-purple-600/30 rounded"></div>
                  <div className="text-xl font-bold text-purple-600">100% SVG</div>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-border flex items-center justify-between text-xs text-content-subtle">
              <span>{t("Chop etish sifati: 2 metr kenglikkacha kafolatlangan", "Чоп этиш сифати: 2 метр кенгликкача кафолатланган")}</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> {t("Davlat Standardi", "Давлат Стандарти")}
              </span>
            </div>
          </div>
        </div>

        {/* Right Details & Action Panel */}
        <div className="space-y-6">
          <div className="bg-panel border border-border rounded-3xl p-8 space-y-6 shadow-lg">

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600">{category}</span>
              <h1 className="text-2xl font-black text-content mt-1">{title}</h1>
              <p className="text-content-muted text-xs leading-relaxed mt-3">
                {description}
              </p>
              <div className="mt-4">
                {template.isFree ? (
                  <span className="text-lg font-black text-emerald-600">{t("Bepul", "Бепул")}</span>
                ) : (
                  <span className="text-lg font-black text-content">{template.price.toLocaleString()} UZS</span>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={handleCreateProject}
                disabled={creating}
                className="w-full py-4 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white rounded-2xl font-extrabold text-sm transition-all shadow-lg shadow-brand-600/25 flex items-center justify-center gap-2 group active:scale-95 disabled:opacity-50"
              >
                <span>{creating ? t("Yuklanmoqda...", "Юкланмоқда...") : t("Ushbu Shablonni Tahrirlash", "Ушбу Шаблонни Таҳрирлаш")}</span>
                {!creating && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
              </button>

              <div className="flex gap-3">
                <button onClick={copyToClipboard} className="flex-1 py-3 bg-surface border border-border text-content rounded-xl font-bold text-xs hover:bg-panel transition-colors flex items-center justify-center gap-1.5">
                  <Download className="w-4 h-4 text-brand-600" /> {t("Nusxa ko'chirish", "Нусха кўчириш")}
                </button>
                <button onClick={handleShare} className="flex-1 py-3 bg-surface border border-border text-content rounded-xl font-bold text-xs hover:bg-panel transition-colors flex items-center justify-center gap-1.5">
                  <Share2 className="w-4 h-4 text-indigo-600" /> {t("Ulashish", "Улашиш")}
                </button>
              </div>

              {notice && (
                <p className={`text-xs font-bold rounded-xl px-3 py-2 border ${
                  notice.type === 'success'
                    ? 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20'
                    : 'text-rose-600 bg-rose-500/10 border-rose-500/20'
                }`}>
                  {notice.message}
                </p>
              )}
            </div>

            {/* Included Features Checklist */}
            <div className="pt-6 border-t border-border space-y-4">
              <h3 className="font-bold text-content text-xs uppercase tracking-wider">{t("Imkoniyatlar ro'yxati:", "Имкониятлар рўйхати:")}</h3>

              <ul className="space-y-3 text-xs text-content-muted">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t("AI orqali matnlarni avto-to'ldirish", "AI орқали матнларни авто-тўлдириш")}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t("Excel (xlsx) jadval sinxronizatsiyasi", "Excel (xlsx) жадвал синхронизацияси")}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t("Lotin va Kirill alifbolarida avto-tarjima", "Лотин ва Кирилл алифболарида авто-таржима")}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t("100% Vector SVG & CMYK chop etish", "100% Vector SVG & CMYK чоп этиш")}</span>
                </li>
              </ul>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
