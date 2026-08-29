'use client';

import React from 'react';
import { ImageIcon, Upload, X } from 'lucide-react';

export function HtmlImageInspector({
  widthPercent,
  onWidthChange,
  borderRadiusPercent,
  onBorderRadiusChange,
  onReplace,
  onDeselect,
  disabled,
  t,
}: {
  widthPercent: number;
  onWidthChange: (percent: number) => void;
  borderRadiusPercent: number;
  onBorderRadiusChange: (percent: number) => void;
  onReplace: () => void;
  onDeselect: () => void;
  disabled?: boolean;
  t: (latn: string, cyrl: string) => string;
}) {
  return (
    <div className="p-4 space-y-4">
      <div className="rounded-2xl border border-border bg-overlay p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-subtle flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-brand-500" />
            {t('Tanlangan rasm', 'Танланган расм')}
          </span>
          <button onClick={onDeselect} className="p-1 rounded-lg text-content-subtle hover:text-content hover:bg-overlay transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={onReplace}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:opacity-90 text-white font-bold text-xs transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-brand-600/20"
        >
          <Upload className="w-3.5 h-3.5" />
          {t('Rasmni almashtirish', 'Расмни алмаштириш')}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-overlay p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-content-subtle uppercase tracking-wider">
          <span>{t('Kenglik', 'Кенглик')}</span>
          <span className="font-mono text-content normal-case text-xs">{widthPercent}%</span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          step={1}
          value={widthPercent}
          disabled={disabled}
          onChange={(e) => onWidthChange(Number(e.target.value))}
          className="w-full accent-brand-600"
        />
        <p className="text-[10px] text-content-subtle leading-relaxed">
          {t(
            "Konteyner (idish) kengligiga nisbatan foizda o'lchanadi.",
            'Контейнер (идиш) кенглигига нисбатан фоизда ўлчанади.'
          )}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-overlay p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-content-subtle uppercase tracking-wider">
          <span>{t('Burchaklarni yumaloqlash', 'Бурчакларни юмалоқлаш')}</span>
          <span className="font-mono text-content normal-case text-xs">{borderRadiusPercent}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={50}
          step={1}
          value={borderRadiusPercent}
          disabled={disabled}
          onChange={(e) => onBorderRadiusChange(Number(e.target.value))}
          className="w-full accent-brand-600"
        />
        <p className="text-[10px] text-content-subtle leading-relaxed">
          {t(
            "To'rtburchak rasmni doiraga aylantirish uchun eng oxirigacha suring.",
            "Тўртбурчак расмни доирага айлантириш учун энг охиригача суринг."
          )}
        </p>
      </div>
    </div>
  );
}
