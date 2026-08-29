'use client';

import React from 'react';
import { PaintBucket, Pipette, X } from 'lucide-react';

const SWATCHES = ['#0f172a', '#ffffff', '#dc2626', '#f97316', '#eab308', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777'];

// Chromium-only browser API (not in the DOM lib types this project targets)
// that opens a native, OS-level color-sampling cursor — the user can pick a
// pixel from *anywhere* on screen, not just inside this page, unlike
// `<input type="color">`'s own swatch grid.
interface EyeDropperResult { sRGBHex: string }
interface EyeDropperApi { open: () => Promise<EyeDropperResult> }
declare global {
  interface Window { EyeDropper?: new () => EyeDropperApi }
}

export function HtmlBackgroundInspector({
  color,
  onColorChange,
  onDeselect,
  disabled,
  t,
}: {
  color: string;
  onColorChange: (hex: string) => void;
  onDeselect: () => void;
  disabled?: boolean;
  t: (latn: string, cyrl: string) => string;
}) {
  const eyeDropperSupported = typeof window !== 'undefined' && !!window.EyeDropper;

  const pickWithEyeDropper = async () => {
    if (!window.EyeDropper) return;
    try {
      const result = await new window.EyeDropper().open();
      onColorChange(result.sRGBHex);
    } catch {
      // User pressed Escape to cancel the pick — not an error.
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="rounded-2xl border border-border bg-overlay p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-content-subtle flex items-center gap-1.5">
            <PaintBucket className="w-3.5 h-3.5 text-brand-500" />
            {t('Tanlangan fon', 'Танланган фон')}
          </span>
          <button onClick={onDeselect} className="p-1 rounded-lg text-content-subtle hover:text-content hover:bg-overlay transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              disabled={disabled}
              title={hex}
              onClick={() => onColorChange(hex)}
              className={`w-6 h-6 rounded-full border shrink-0 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 transition-transform ${
                color.toLowerCase() === hex ? 'border-brand-600 ring-2 ring-brand-600/40' : 'border-black/10 dark:border-white/20'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <div className="relative w-6 h-6 rounded-full border border-dashed border-content-subtle shrink-0 overflow-hidden bg-[conic-gradient(from_180deg,red,yellow,lime,cyan,blue,magenta,red)]">
            <input
              type="color"
              value={color}
              disabled={disabled}
              onChange={(e) => onColorChange(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
              title={t('Boshqa rang tanlash', 'Бошқа ранг танлаш')}
            />
          </div>
          {eyeDropperSupported && (
            <button
              type="button"
              disabled={disabled}
              onClick={pickWithEyeDropper}
              title={t("Pipetka — ekrandagi istalgan rangni tanlash", 'Пипетка — экрандаги истаган рангни танлаш')}
              className="w-6 h-6 rounded-full border border-border bg-panel shrink-0 flex items-center justify-center text-content-muted hover:text-brand-600 hover:border-brand-500/50 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 transition-transform"
            >
              <Pipette className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <div className="w-6 h-6 rounded-lg border border-black/10 dark:border-white/15 shrink-0" style={{ backgroundColor: color }} />
          <span className="text-[10px] font-mono text-content-subtle uppercase">{color}</span>
        </div>
      </div>

      <p className="text-[10px] text-content-subtle leading-relaxed">
        {t(
          "Karta yoki sarlavha fonini o'zgartirmoqdasiz. Boshqa fonni tanlash uchun uni ustiga bosing.",
          'Карта ёки сарлавҳа фонини ўзгартирмоқдасиз. Бошқа фонни танлаш учун уни устига босинг.'
        )}
      </p>
    </div>
  );
}
