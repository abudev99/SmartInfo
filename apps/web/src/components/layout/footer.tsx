"use client";

import Link from "next/link";
import { Hexagon, Mail, Phone, MapPin, ShieldCheck, Sparkles, ArrowUpRight } from "lucide-react";
import { useScript } from "@/components/script-provider";

export default function Footer() {
  const { t } = useScript();

  return (
    <footer className="bg-panel border-t border-border pt-16 pb-12 relative overflow-hidden font-sans">
      {/* Subtle Background Glow Accent */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">

          {/* Col 1: Brand Info */}
          <div className="lg:col-span-2">
            <Link href="/" className="font-bold text-2xl tracking-tight text-content mb-4 flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white font-black shadow-md shadow-brand-600/20">
                S
              </span>
              <span className="font-black">SmartInfo</span>
            </Link>

            <p className="text-content-muted text-sm leading-relaxed max-w-sm mb-6">
              {t(
                "O'zbekiston tashkilotlari, vazirlik va banklari uchun sun'iy idrokka asoslangan hisobot, taqdimot va posterlarni tayyorlash platformasi.",
                "Ўзбекистон ташкилотлари, вазирлик ва банклари учун сунъий идрокка асосланган ҳисобот, тақдимот ва постерларни тайёрлаш платформаси."
              )}
            </p>

            <div className="flex items-center gap-3 text-xs text-content-subtle bg-surface p-3 rounded-xl border border-border w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>{t("Korporativ va Davlat standartlariga to'liq mos", "Корпоратив ва Давлат стандартларига тўлиқ мос")}</span>
            </div>
          </div>

          {/* Col 2: Mahsulot */}
          <div>
            <h3 className="font-bold text-content text-sm uppercase tracking-wider mb-4 text-brand-600 dark:text-brand-400">
              {t("Mahsulot", "Маҳсулот")}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/qoliplar" className="text-sm text-content-muted hover:text-brand-600 transition-colors flex items-center gap-1 group">
                  <span>{t("Qoliplar katalogi", "Қолиплар каталоги")}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              </li>
              <li>
                <Link href="/#ai-yordamchi" className="text-sm text-content-muted hover:text-brand-600 transition-colors flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>{t("Sun'iy Idrok Yordamchisi", "Сунъий Идрок ёрдамчиси")}</span>
                </Link>
              </li>
              <li>
                <Link href="/#xususiyatlar" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("Excel & Word Integratsiyasi", "Excel & Word Интеграцияси")}
                </Link>
              </li>
              <li>
                <Link href="/#xususiyatlar" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("1-Bosishda Avto-tarjima", "1-Босишда Авто-таржима")}
                </Link>
              </li>
              <li>
                <Link href="/editor" target="_blank" rel="noopener noreferrer" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("Vektorli Onlayn Muharrir", "Векторли Онлайн Муҳаррир")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Platforma */}
          <div>
            <h3 className="font-bold text-content text-sm uppercase tracking-wider mb-4 text-brand-600 dark:text-brand-400">
              {t("Platforma", "Платформа")}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/cabinet" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("Shaxsiy Kabinet", "Шахсий Кабинет")}
                </Link>
              </li>
              <li>
                <Link href="/cabinet/brand-kit" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("Brend-Kit sozlamalari", "Бренд-Кит созламалари")}
                </Link>
              </li>
              <li>
                <Link href="/cabinet/payments" className="text-sm text-content-muted hover:text-brand-600 transition-colors">
                  {t("To'lovlar va Cheklar", "Тўловлар ва Чеклар")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Bog'lanish & Huquqiy */}
          <div>
            <h3 className="font-bold text-content text-sm uppercase tracking-wider mb-4 text-brand-600 dark:text-brand-400">
              {t("Bog'lanish", "Боғланиш")}
            </h3>
            <ul className="space-y-3 text-sm text-content-muted">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-600 shrink-0" />
                <span>info@smartinfo.uz</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-600 shrink-0" />
                <span>+998 (71) 200-00-00</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
                <span>Toshkent sh., O'zbekiston</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Divider */}
        <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-content-subtle">
          <p>© {new Date().getFullYear()} SmartInfo SaaS. {t("Barcha huquqlar himoyalangan.", "Барча ҳуқуқлар ҳимояланган.")}</p>

          <div className="flex items-center gap-6">
            <span className="hover:text-content cursor-pointer transition-colors">
              {t("Maxfiylik siyosati", "Махфийлик сиёсати")}
            </span>
            <span className="hover:text-content cursor-pointer transition-colors">
              {t("Foydalanish shartlari", "Фойдаланиш шартлари")}
            </span>
            <span className="bg-brand-600/10 text-brand-600 font-semibold px-2.5 py-1 rounded-md">
              v2.0.0 Enterprise
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
