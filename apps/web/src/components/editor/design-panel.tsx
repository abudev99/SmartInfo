'use client';

import React from 'react';
import { Palette } from 'lucide-react';
import type { DocumentType, HtmlThemeType } from '@smartinfo/template-engine';

const HTML_THEME_ROLES: { key: keyof HtmlThemeType; latn: string; cyrl: string; fallback: string }[] = [
  { key: 'primary', latn: 'Asosiy rang', cyrl: 'Асосий ранг', fallback: '#0A7FBF' },
  { key: 'secondary', latn: "Qo'shimcha rang", cyrl: 'Қўшимча ранг', fallback: '#14181D' },
  { key: 'accent', latn: 'Urg\'u rangi', cyrl: 'Урғу ранги', fallback: '#0E7C4A' },
  { key: 'text', latn: 'Matn rangi', cyrl: 'Матн ранги', fallback: '#111111' },
];

export function DesignPanel({
  document,
  onChange,
  t,
  disabled,
}: {
  document: DocumentType;
  onChange: (newDoc: DocumentType) => void;
  t: (latn: string, cyrl: string) => string;
  disabled?: boolean;
}) {
  if (document.type === 'html') {
    const theme = document.theme || {};
    return (
      <div className="p-4 space-y-4">
        <div className="text-[11px] text-content-subtle leading-relaxed">
          {t(
            "Bu ranglar shablon CSS'ida var(--primary-color) kabi o'zgaruvchilarga bog'langan joylarni yangilaydi.",
            "Бу ранглар шаблон CSS'ида var(--primary-color) каби ўзгарувчиларга боғланган жойларни янгилайди."
          )}
        </div>
        <div className="rounded-2xl border border-border bg-overlay divide-y divide-border overflow-hidden">
          {HTML_THEME_ROLES.map(({ key, latn, cyrl, fallback }) => {
            const color = theme[key] || fallback;
            return (
              <div key={key} className="flex items-center gap-3 px-3.5 py-3 hover:bg-overlay-strong transition-colors">
                <div className="relative w-7 h-7 rounded-lg shrink-0 border border-black/10 dark:border-white/15 overflow-hidden shadow-inner" style={{ backgroundColor: color }}>
                  <input
                    type="color"
                    value={color}
                    disabled={disabled}
                    onChange={(e) => {
                      if (document.type !== 'html') return;
                      onChange({ ...document, theme: { ...document.theme, [key]: e.target.value } });
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                </div>
                <span className="text-xs font-semibold text-content flex-1 truncate">{t(latn, cyrl)}</span>
                <span className="text-[10px] font-mono text-content-subtle uppercase">{color}</span>
              </div>
            );
          })}
        </div>
        <div className="text-[11px] text-content-subtle leading-relaxed border-t border-border pt-3">
          {t(
            "Matnni belgilab, tepadagi asboblar panelidan shrift o'lchami, rang va formatni sozlang. Rasm ustiga bosib uni tanlang va o'lchamini o'zgartiring.",
            "Матнни белгилаб, тепадаги асбоблар панелидан шрифт ўлчами, ранг ва форматни созланг. Расм устига босиб уни танланг ва ўлчамини ўзгартиринг."
          )}
        </div>
      </div>
    );
  }

  const palette = document.palette || {};
  const roles = Object.keys(palette);

  if (roles.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-content-subtle flex flex-col items-center gap-2">
        <Palette className="w-4 h-4" />
        {t('Bu shablon uchun ranglar sozlanmagan', 'Бу шаблон учун ранглар созланмаган')}
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="rounded-2xl border border-border bg-overlay divide-y divide-border overflow-hidden">
        {roles.map((role) => {
          const color = palette[role];
          return (
            <div key={role} className="flex items-center gap-3 px-3.5 py-3 hover:bg-overlay-strong transition-colors">
              <div className="relative w-7 h-7 rounded-lg shrink-0 border border-black/10 dark:border-white/15 overflow-hidden shadow-inner" style={{ backgroundColor: color }}>
                <input
                  type="color"
                  value={color}
                  disabled={disabled}
                  onChange={(e) => {
                    const newDoc = JSON.parse(JSON.stringify(document)) as DocumentType;
                    if (newDoc.type !== 'html') newDoc.palette = { ...newDoc.palette, [role]: e.target.value };
                    onChange(newDoc);
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                />
              </div>
              <span className="text-xs font-semibold text-content flex-1 capitalize truncate">{role}</span>
              <span className="text-[10px] font-mono text-content-subtle uppercase">{color}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
