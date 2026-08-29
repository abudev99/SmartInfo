'use client';

import React, { useRef } from 'react';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Minus, Plus } from 'lucide-react';
import { detectDominantScript } from '@/lib/transliterate';

const SWATCHES = ['#0f172a', '#ffffff', '#dc2626', '#16a34a', '#2563eb', '#7c3aed', '#d97706', '#0891b2'];

/**
 * A floating ribbon that formats whatever text is currently selected inside
 * a `[data-editable="text"]` region of the live template — which now
 * renders inside an isolated iframe (HtmlTemplateRenderer), not this page's
 * own DOM. `getWindow` returns that iframe's `contentWindow`; every
 * selection/execCommand call below runs against *that* window explicitly
 * (never the bare `window`/`document` globals, which would act on the host
 * editor page and silently do nothing).
 *
 * It never touches React state directly — every action mutates the live
 * contentEditable DOM and then calls `onAfterFormat` so the renderer commits
 * that DOM back into `document.html` the same way a text blur normally would.
 */
export function HtmlFormattingToolbar({
  disabled,
  getWindow,
  onAfterFormat,
  t,
}: {
  disabled?: boolean;
  getWindow: () => Window | null;
  onAfterFormat: () => void;
  t: (latn: string, cyrl: string) => string;
}) {
  const savedRangeRef = useRef<Range | null>(null);

  const withSelection = (fn: (win: Window) => void) => {
    const win = getWindow();
    const sel = win?.getSelection();
    if (!win || !sel || sel.rangeCount === 0) return;
    try {
      fn(win);
    } catch {
      // execCommand throws in edge cases (e.g. no active editable focus) —
      // treat as a no-op rather than crashing the editor.
    }
    onAfterFormat();
  };

  const exec = (command: string, value?: string) => withSelection((win) => {
    win.document.execCommand(command, false, value);
  });

  const stepFontSize = (deltaPx: number) => withSelection((win) => {
    const sel = win.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    // `instanceof win.HTMLElement` would be the natural check, but the
    // selection lives in the iframe's own realm — an element from *that*
    // window is never `instanceof` a constructor pulled off a different
    // window object. nodeType is realm-independent, so it works regardless.
    const anchorNode = sel.anchorNode;
    const anchorEl = (anchorNode?.nodeType === 1 ? anchorNode : anchorNode?.parentElement) as HTMLElement | null;
    const currentPx = anchorEl ? parseFloat(win.getComputedStyle(anchorEl).fontSize) || 16 : 16;
    const newPx = Math.max(6, Math.min(120, Math.round(currentPx + deltaPx)));

    // Wraps the selection in a <span style="font-size:...px"> directly via
    // the Range API rather than execCommand('fontSize', ...). The previous
    // execCommand-based version relied on it emitting a legacy <font
    // size="7"> tag to swap out for a precise px value, but that only holds
    // while `styleWithCSS` is off — a global, document-sticky flag that
    // applyColor() below turns on and never restores. Once it's on (i.e.
    // any time after the color picker has been used even once), execCommand
    // writes size 7 as a browser-defined keyword size (Chromium: ~48px)
    // directly as inline style instead of a <font> tag, so the intended
    // +/-1px nudge was actually snapping to a fixed, much larger size no
    // matter what deltaPx was. Doing the wrap ourselves needs no legacy
    // command and has no shared state to collide with.
    const range = sel.getRangeAt(0);
    const span = win.document.createElement('span');
    span.style.fontSize = `${newPx}px`;
    span.appendChild(range.extractContents());
    range.insertNode(span);

    // Re-select the wrapped text so a follow-up size click steps from what
    // was just applied, and so the toolbar's other buttons (bold, color,
    // ...) still act on it.
    sel.removeAllRanges();
    const newRange = win.document.createRange();
    newRange.selectNodeContents(span);
    sel.addRange(newRange);
  });

  // Converts just the selected text between Lotin/Kirill, guessing the
  // direction from the selection's own letter mix (see
  // detectDominantScript) — independent of `withSelection` since it needs
  // to hold the Range across an async fetch and commit only once that
  // resolves; withSelection's synchronous helper would call `onAfterFormat`
  // immediately, before the replacement text even comes back.
  const convertSelectionScript = async () => {
    const win = getWindow();
    const sel = win?.getSelection();
    if (!win || !sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const selectedText = range.toString();
    if (!selectedText.trim()) return;
    const targetScript = detectDominantScript(selectedText) === 'cyrl' ? 'latn' : 'cyrl';
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selectedText, targetScript }),
      });
      const data = await res.json();
      if (!data.ok || typeof data.data?.translatedText !== 'string') return;
      range.deleteContents();
      range.insertNode(win.document.createTextNode(data.data.translatedText));
      onAfterFormat();
    } catch {
      // no-op — matches this toolbar's existing "never crash the editor" policy
    }
  };

  const applyColor = (hex: string) => withSelection((win) => {
    // styleWithCSS makes foreColor emit <span style="color:..."> instead of
    // the legacy <font color> tag — same sanitizer-safety reason as above.
    win.document.execCommand('styleWithCSS', false, 'true');
    win.document.execCommand('foreColor', false, hex);
  });

  const saveSelectionBeforePicker = () => {
    const sel = getWindow()?.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const applyCustomColor = (hex: string) => {
    // The native color picker steals focus to its own popup, which drops
    // the contentEditable selection before onChange fires — restore the
    // Range captured on mousedown (right before the picker opened) first.
    const sel = getWindow()?.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
    applyColor(hex);
  };

  const btn = 'flex items-center justify-center w-8 h-8 rounded-lg text-content-muted hover:text-content hover:bg-overlay active:bg-overlay-strong transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent';
  const sep = <div className="w-px h-5 bg-border/80 mx-1.5 shrink-0" />;

  return (
    <div className="pointer-events-auto inline-flex items-center gap-0.5 px-2 py-1.5 rounded-2xl border border-border bg-panel/95 backdrop-blur-xl shadow-2xl shadow-black/40">
      <button type="button" disabled={disabled} title={t('Qalin', 'Қалин')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('bold'); }}>
        <Bold className="w-4 h-4" />
      </button>
      <button type="button" disabled={disabled} title={t('Qiyshiq', 'Қийшиқ')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('italic'); }}>
        <Italic className="w-4 h-4" />
      </button>
      <button type="button" disabled={disabled} title={t("Tagi chizilgan", 'Таги чизилган')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('underline'); }}>
        <Underline className="w-4 h-4" />
      </button>

      {sep}

      <button type="button" disabled={disabled} title={t('Chapga tekislash', 'Чапга текислаш')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('justifyLeft'); }}>
        <AlignLeft className="w-4 h-4" />
      </button>
      <button type="button" disabled={disabled} title={t('O\'rtaga tekislash', 'Ўртага текислаш')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('justifyCenter'); }}>
        <AlignCenter className="w-4 h-4" />
      </button>
      <button type="button" disabled={disabled} title={t('O\'ngga tekislash', 'Ўнгга текислаш')} className={btn} onMouseDown={(e) => { e.preventDefault(); exec('justifyRight'); }}>
        <AlignRight className="w-4 h-4" />
      </button>

      {sep}

      <button type="button" disabled={disabled} title={t('Shriftni kichraytirish', 'Шрифтни кичрайтириш')} className={btn} onMouseDown={(e) => { e.preventDefault(); stepFontSize(-1); }}>
        <Minus className="w-4 h-4" />
      </button>
      <span className="text-[10px] font-bold text-content-subtle px-0.5 select-none w-7 text-center">{t('A', 'A')}</span>
      <button type="button" disabled={disabled} title={t('Shriftni kattalashtirish', 'Шрифтни катталаштириш')} className={btn} onMouseDown={(e) => { e.preventDefault(); stepFontSize(1); }}>
        <Plus className="w-4 h-4" />
      </button>

      {sep}

      <button
        type="button"
        disabled={disabled}
        title={t("Belgilangan matnni Lotin/Kirill alifbosiga almashtirish", 'Белгиланган матнни Лотин/Кирилл алифбосига алмаштириш')}
        className={btn}
        onMouseDown={(e) => { e.preventDefault(); convertSelectionScript(); }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="1" y="1" width="10" height="10" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" />
          <text x="6" y="9.3" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="currentColor">K</text>
          <rect x="13" y="13" width="10" height="10" rx="2" fill="#3b82f6" stroke="currentColor" strokeWidth="1.6" />
          <text x="18" y="21.3" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="white">L</text>
          {/* top-right curved arrow: arcs from above the K square over to the L square */}
          <path d="M9 0.5C15 -0.5 20 2 20 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <path d="M17.3 5.2L20.2 7.6L21.8 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* bottom-left curved arrow: arcs from below the L square back to the K square */}
          <path d="M15 23.5C9 24.5 4 22 4 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <path d="M6.7 18.8L3.8 16.4L2.2 19.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      </button>

      {sep}

      <div className="flex items-center gap-1 px-0.5">
        {SWATCHES.map((hex) => (
          <button
            key={hex}
            type="button"
            disabled={disabled}
            title={hex}
            className="w-4.5 h-4.5 rounded-full border border-black/10 dark:border-white/20 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed hover:scale-110 transition-transform"
            style={{ backgroundColor: hex, width: '18px', height: '18px' }}
            onMouseDown={(e) => { e.preventDefault(); applyColor(hex); }}
          />
        ))}
        <div className="relative w-[18px] h-[18px] rounded-full border border-dashed border-content-subtle shrink-0 overflow-hidden bg-[conic-gradient(from_180deg,red,yellow,lime,cyan,blue,magenta,red)]">
          <input
            type="color"
            disabled={disabled}
            onMouseDown={saveSelectionBeforePicker}
            onChange={(e) => applyCustomColor(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
            title={t("Boshqa rang tanlash", 'Бошқа ранг танлаш')}
          />
        </div>
      </div>
    </div>
  );
}
