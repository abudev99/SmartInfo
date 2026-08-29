"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  FileSpreadsheet,
  Globe2,
  Zap,
  Layers,
  Sparkles,
  FileText,
  ChevronRight,
  Printer,
  BarChart3,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useScript } from "@/components/script-provider";
import { TemplatePreviewThumbnail } from "@/components/ui/template-preview-thumbnail";
import type { Template } from "@smartinfo/db";

// Cycled by index so each card gets a distinct accent regardless of how
// many real templates come back from the API.
const CARD_GRADIENTS = [
  "from-blue-600/20 to-indigo-600/20",
  "from-purple-600/20 to-pink-600/20",
  "from-emerald-600/20 to-teal-600/20",
  "from-amber-600/20 to-orange-600/20",
  "from-rose-600/20 to-red-600/20",
  "from-cyan-600/20 to-sky-600/20",
];

export default function Home() {
  const { t, script } = useScript();
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    fetch('/api/templates')
      .then((res) => res.json())
      .then((res) => {
        if (res.ok) setTemplates(res.data);
      })
      .catch(() => {});
  }, []);

  // Homepage teaser: real catalog data, capped at 6 so it lays out as a
  // clean 3-column / 2-row grid instead of growing unbounded.
  const featuredTemplates = templates.slice(0, 6);

  return (
    <div className="space-y-24 pb-20" suppressHydrationWarning>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 border-b border-border/40">
        {/* Glow Blobs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-brand-600/15 via-purple-600/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-content tracking-tight leading-[1.1] mb-8">
            {t("Tayyor taqdimotlar", "Расмий Ҳисоботлар ва Тақдимотларни")} <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              {t("Infografika presentatsiyalar", "Сунъий Идрок Билан Бир Зумда Яратасиз")}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-content-muted max-w-3xl mx-auto mb-10 leading-relaxed font-normal">
            {t(
              "Vazirliklar, banklar, oliygohlar va viloyat hokimliklari uchun tayyorlangan tayyor vector qoliplar, Excel/Word ma'lumotlarini biriktirish va 1-bosishda avto-tarjima platformasi.",
              "Вазирликлар, банклар, олийгоҳлар ва вилоят ҳокимликлари учун тайёрланган тайёр vector қолиплар, Excel/Word маълумотларини бириктириш ва 1-босишда авто-таржима платформаси."
            )}
          </p>

          {/* Call to Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <Link
              href="/auth/royxat"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-base transition-all flex items-center justify-center gap-2 shadow-xl shadow-brand-600/25 active:scale-95"
            >
              <span>{t("Tizimda Sinab Ko'rish", "Тизимда Синаб Кўриш")}</span>
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              href="/qoliplar"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-panel border border-border hover:border-brand-500/50 text-content font-bold text-base hover:bg-surface transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              <Layers className="w-5 h-5 text-brand-600" />
              <span>{t("Qoliplar Katalogi", "Қолиплар Каталоги")}</span>
            </Link>

            <Link
              href="/editor"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-surface border border-border text-content-muted hover:text-content hover:bg-panel transition-all text-sm font-semibold flex items-center justify-center gap-1.5"
            >
              <Zap className="w-4 h-4 text-amber-500" />
              <span>{t("Muharrir Demo", "Муҳаррир Демо")}</span>
            </Link>
          </div>

          {/* Hero Visual Mockup */}
          <div className="relative max-w-5xl mx-auto rounded-3xl border border-border bg-panel/80 p-3 sm:p-5 shadow-2xl shadow-brand-600/10 backdrop-blur-xl overflow-hidden group">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-brand-600 via-purple-600 to-emerald-500" />

            {/* Window Chrome Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border px-3">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
                <span className="ml-2 text-xs font-mono text-content-subtle">SmartInfo AI Canvas — 2026_Report_Final.pdf</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold bg-brand-600/10 text-brand-600 px-2.5 py-1 rounded-full">
                  100% Sifatli namunalar
                </span>
              </div>
            </div>

            {/* UI Mockup Content */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-surface rounded-2xl p-4 sm:p-6 border border-border text-left">

              {/* AI Sidebar Demo */}
              <div className="md:col-span-4 bg-panel rounded-xl p-4 border border-border space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-content flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-brand-600" />
                    {t("AI Asistent", "AI Асистент")}
                  </span>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full font-bold">ONLINE</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="bg-surface p-2.5 rounded-lg border border-border text-content-muted">
                    💬 {t("Mening hisobotim uchun asosiy ko'rsatkichlarni shakllantirib ber.", "Менинг ҳисоботим учун асосий кўрсаткичларни шакллантириб бер.")}
                  </div>
                  <div className="bg-brand-600/10 p-3 rounded-lg border border-brand-600/20 text-content space-y-1">
                    <span className="font-bold text-brand-600 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI Tahlil:
                    </span>
                    <p className="text-[11px] text-content-muted leading-relaxed">
                      {t("2026-yil 1-yarim yillik o'sish sur'ati +14.8% ni tashkil etdi. Diagramma va jadval avto-to'ldirildi.", "2026-йил 1-ярим йиллик ўсиш суръати +14.8% ни ташкил этди. Диаграмма ва жадвал авто-тўлдирилди.")}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="text-[11px] font-semibold text-content-subtle">{t("Bitta bosishda harakatlar:", "Битта босишда ҳаракатлар:")}</div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <button className="p-2 rounded-lg bg-surface border border-border hover:border-brand-500 font-medium text-content text-center">
                      📊 Excel Sync
                    </button>
                    <button className="p-2 rounded-lg bg-surface border border-border hover:border-brand-500 font-medium text-content text-center">
                      🌐 Lotin ↔ Kirill
                    </button>
                  </div>
                </div>
              </div>

              {/* Main Document Canvas Demo */}
              <div className="md:col-span-8 bg-panel rounded-xl p-6 border border-border flex flex-col justify-between shadow-inner relative min-h-[300px]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-6 w-1/3 bg-brand-600/20 rounded-md animate-pulse"></div>
                    <span className="text-xs text-content-subtle font-mono">Format: A4 Print Ready</span>
                  </div>

                  <div className="h-4 w-2/3 bg-content/10 rounded"></div>

                  <div className="grid grid-cols-3 gap-3 pt-4">
                    <div className="bg-surface p-3 rounded-lg border border-border text-center">
                      <div className="text-xl font-bold text-brand-600">+24.5%</div>
                      <div className="text-[10px] text-content-muted mt-0.5">{t("Yillik O'sish", "Йиллик Ўсиш")}</div>
                    </div>
                    <div className="bg-surface p-3 rounded-lg border border-border text-center">
                      <div className="text-xl font-bold text-emerald-600">4.8 mlrd</div>
                      <div className="text-[10px] text-content-muted mt-0.5">{t("Sof Daromad", "Соф Даромад")}</div>
                    </div>
                    <div className="bg-surface p-3 rounded-lg border border-border text-center">
                      <div className="text-xl font-bold text-purple-600">100% SVG</div>
                      <div className="text-[10px] text-content-muted mt-0.5">{t("Vektor Sifat", "Вектор Сифат")}</div>
                    </div>
                  </div>

                  <div className="h-20 bg-surface rounded-lg border border-border p-3 flex items-center justify-around">
                    <BarChart3 className="w-12 h-12 text-brand-600" />
                    <div className="space-y-1">
                      <div className="h-2 w-32 bg-brand-600/30 rounded"></div>
                      <div className="h-2 w-24 bg-emerald-600/30 rounded"></div>
                      <div className="h-2 w-28 bg-purple-600/30 rounded"></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border text-xs text-content-subtle">
                  <span>© SmartInfo Engine</span>
                  <span className="text-brand-600 font-bold flex items-center gap-1">
                    <Printer className="w-3.5 h-3.5" /> 300 DPI Export Ready
                  </span>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* Core Features Grid */}
      <section id="xususiyatlar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-content tracking-tight">
            <span className="bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">
              {t("Asosiy Imkoniyatlari", "Асосий Имкониятлари")}
            </span>
          </h2>
          <p className="text-content-muted text-base sm:text-lg">
            {t(
              "Hujjatlarni tayyorlashdagi muammolarni bartaraf etish uchun eng ilg'or texnologiyalardan foydalaning.",
              "Ҳужжатларни тайёрлашдаги муаммоларни бартараф этиш учун энг илғор технологиялардан фойдаланинг."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Card 1 */}
          <div className="bg-panel p-8 rounded-3xl border border-border hover:border-brand-500/50 hover:shadow-xl transition-all duration-300 group flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-brand-600/20">
                <Bot className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-content mb-3">
                {t("Sun'iy Idrok (AI) Yordamchisi", "Сунъий Идрок (AI) ёрдамчиси")}
              </h3>
              <p className="text-content-muted text-sm leading-relaxed">
                {t(
                  "Matnlarni avtomatik umumlashtirish, tahlil qilish va qolipdagi mos maydonlarga bir zumda joylashtirish.",
                  "Матнларни автоматик умумлаштириш, таҳлил қилиш ва қолипдаги мос майдонларга бир зумда жойлаштириш."
                )}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-border/50 text-xs font-semibold text-brand-600 flex items-center gap-1">
              <span>{t("Avto-analiz tizimi", "Авто-анализ тизими")}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-panel p-8 rounded-3xl border border-border hover:border-brand-500/50 hover:shadow-xl transition-all duration-300 group flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-emerald-600/20">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-content mb-3">
                {t("Word & Excel Integratsiyasi", "Word & Excel Интеграцияси")}
              </h3>
              <p className="text-content-muted text-sm leading-relaxed">
                {t(
                  "Excel jadvallaridagi ma'lumotlarni SVG diagramma va ko'rsatkichlarga uzviy ravishda o'tkazish.",
                  "Excel жадвалларидаги маълумотларни SVG диаграмма ва кўрсаткичларга узвий равишда ўтказиш."
                )}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-border/50 text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <span>{t("Nativ Format Qo'llab-quvvatlash", "Натив Формат Қўллаб-қувватлаш")}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-panel p-8 rounded-3xl border border-border hover:border-brand-500/50 hover:shadow-xl transition-all duration-300 group flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform shadow-lg shadow-purple-600/20">
                <Globe2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-content mb-3">
                {t("1-Bosishda Avto-Tarjima", "1-Босишда Авто-Таржима")}
              </h3>
              <p className="text-content-muted text-sm leading-relaxed">
                {t(
                  "Hujjatni Lotin alifbosidan Kirill alifbosiga, rus va ingliz tillariga bir necha soniyada o'giring.",
                  "Ҳужжатни Лотин алифбосидан Кирилл алифбосига, рус ва инглиз тилларига бир неча сонияда ўгиринг."
                )}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-border/50 text-xs font-semibold text-purple-600 flex items-center gap-1">
              <span>{t("Lotin ↔ Кирилл Nativ", "Lotin ↔ Кирилл Натив")}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>

        </div>
      </section>

      {/* Featured Templates Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="text-3xl font-extrabold text-content tracking-tight">
              {t("Ommabop Tayyor Shablonlar", "Оммабоп Тайёр Шаблонлар")}
            </h2>
            <p className="text-content-muted text-sm mt-1">
              {t("Rasmiy tayyor namunalardan birini tanlang va tahrirlashni boshlang.", "Расмий тайёр намуналардан бирини танланг ва таҳрирлашни бошланг.")}
            </p>
          </div>

          <Link href="/qoliplar" className="inline-flex items-center gap-1.5 text-brand-600 font-bold text-sm hover:text-brand-700 transition-colors">
            <span>{t("Barcha Qoliplarni Ko'rish", "Барча Қолипларни Кўриш")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredTemplates.map((tpl, i) => (
            <div key={tpl.slug} className="bg-panel border border-border rounded-2xl overflow-hidden hover:border-brand-500/50 hover:shadow-lg transition-all duration-300 flex flex-col group">
              <div className={`h-56 bg-gradient-to-tr ${CARD_GRADIENTS[i % CARD_GRADIENTS.length]} relative overflow-hidden`}>
                {tpl.content ? (
                  <TemplatePreviewThumbnail content={tpl.content} className="absolute inset-0 p-4" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <FileText className="w-10 h-10 text-brand-600/30 group-hover:scale-110 transition-transform" />
                  </div>
                )}
                <span className="absolute top-3 right-3 z-10 text-[10px] font-bold px-2.5 py-0.5 bg-panel text-content rounded-full shadow-sm border border-border">
                  {tpl.isFree ? t("Bepul", "Бепул") : `${tpl.price.toLocaleString()} UZS`}
                </span>
                <span className="absolute bottom-3 left-3 z-10 text-[11px] font-semibold text-content-muted bg-panel/80 backdrop-blur-md px-2 py-0.5 rounded-md w-fit border border-border">
                  {tpl.format}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider">
                    {script === 'cyrl' ? tpl.categoryCyrl : tpl.category}
                  </span>
                  <h3 className="text-sm font-bold text-content mt-1 group-hover:text-brand-600 transition-colors">
                    {script === 'cyrl' ? tpl.titleCyrl : tpl.title}
                  </h3>
                </div>

                <Link
                  href={`/editor?template=${tpl.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pt-3 border-t border-border flex items-center justify-between text-brand-600 hover:text-brand-700 font-bold text-xs transition-colors"
                >
                  <span>{t("Tahrirlash", "Таҳрирлаш")}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
