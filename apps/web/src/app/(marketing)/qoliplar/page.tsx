"use client";

import Link from "next/link";
import { Search, FileText, ArrowRight, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { useScript } from "@/components/script-provider";
import type { Template } from '@smartinfo/db';

export default function TemplatesPage() {
  const { t, script } = useScript();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Barchasi");

  const categories = ["Barchasi", "Hisobotlar", "Taqdimotlar", "Posterlar", "Infografika"];

  useEffect(() => {
    fetch('/api/templates')
      .then(res => res.json())
      .then(res => {
        if (res.ok) setTemplates(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filteredTemplates = templates.filter(tpl => {
    const title = script === 'cyrl' ? tpl.titleCyrl : tpl.title;
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "Barchasi" || tpl.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-600/10 text-brand-600 text-xs font-bold">
          <Layers className="w-3.5 h-3.5" />
          {t("Rasmiy Qoliplar Kutubxonasi", "Расмий Қолиплар Кутубхонаси")}
        </div>

        <h1 className="text-4xl sm:text-5xl font-black text-content tracking-tight">
          {t("Tayyor Hujjat Shablonlari", "Тайёр Ҳужжат Шаблонлари")}
        </h1>
        <p className="text-content-muted text-base">
          {t(
            "Vazirliklar, banklar va korxonalar uchun professional darajada tayyorlangan vector SVG shablonlar.",
            "Вазирликлар, банклар ва корхоналар учун профессионал даражада тайёрланган vector SVG шаблонлар."
          )}
        </p>
      </div>

      {/* Controls: Search & Category Chips */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-panel p-4 rounded-2xl border border-border shadow-sm">

          {/* Search Input */}
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-content-subtle w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Shablon nomini qidirish...", "Шаблон номини қидириш...")}
              className="w-full pl-11 pr-4 py-2.5 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600/30 text-content text-sm placeholder:text-content-subtle transition-all"
            />
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-brand-600 text-white shadow-md'
                    : 'bg-surface border border-border text-content-muted hover:text-content hover:bg-panel'
                }`}
              >
                {t(cat, cat === "Barchasi" ? "Барчаси" : cat === "Hisobotlar" ? "Ҳисоботлар" : cat === "Taqdimotlar" ? "Тақдимотлар" : cat === "Posterlar" ? "Постерлар" : "Инфографика")}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="text-center py-20 text-content-muted text-sm">
          {t("Yuklanmoqda...", "Юкланмоқда...")}
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="text-center py-20 text-content-muted text-sm">
          {t("Hech qanday shablon topilmadi.", "Ҳеч қандай шаблон топилмади.")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredTemplates.map((tpl) => (
            <div key={tpl.slug} className="bg-panel border border-border rounded-3xl overflow-hidden hover:border-brand-500/50 hover:shadow-2xl transition-all duration-300 flex flex-col group">

              {/* Card Header Graphics */}
              <div className="h-52 bg-surface border-b border-border p-6 flex flex-col justify-between relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-brand-600/5 to-purple-600/5 opacity-50" />

                <div className="flex justify-between items-center relative z-10">
                  <span className="text-[10px] font-extrabold px-3 py-1 bg-brand-600/10 text-brand-600 rounded-full border border-brand-600/20">
                    {script === 'cyrl' ? tpl.categoryCyrl : tpl.category}
                  </span>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${tpl.isFree ? 'bg-emerald-500/10 text-emerald-600' : 'bg-surface text-content-muted border border-border'}`}>
                    {tpl.isFree ? t("BEPUL", "БЕПУЛ") : `${tpl.price.toLocaleString()} UZS`}
                  </span>
                </div>

                <div className="flex items-center justify-center py-4 relative z-10">
                  <FileText className="w-16 h-16 text-content-subtle/30 group-hover:scale-110 group-hover:text-brand-600/40 transition-all duration-300" />
                </div>

                <div className="relative z-10 flex justify-between items-center text-xs text-content-subtle font-mono">
                  <span>{tpl.format}</span>
                  <span className="text-[10px] bg-panel px-2 py-0.5 rounded border border-border">Vector SVG</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-content group-hover:text-brand-600 transition-colors">
                    {script === 'cyrl' ? tpl.titleCyrl : tpl.title}
                  </h3>
                  <p className="text-content-muted text-xs leading-relaxed mt-2">
                    {script === 'cyrl' ? tpl.descriptionCyrl : tpl.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
                  <Link
                    href={`/qoliplar/${tpl.slug}`}
                    className="flex-1 py-2.5 rounded-xl bg-surface border border-border hover:bg-panel text-content text-center font-bold text-xs transition-colors"
                  >
                    {t("Batafsil", "Батафсил")}
                  </Link>

                  <Link
                    href={`/editor?template=${tpl.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-center font-bold text-xs transition-all shadow-md shadow-brand-600/20 flex items-center justify-center gap-1"
                  >
                    <span>{t("Tahrirlash", "Таҳрирлаш")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
