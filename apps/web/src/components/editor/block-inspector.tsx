'use client';

import React from 'react';
import { X, Type, Hash, Table as TableIcon, BarChart3, Image as ImageIcon } from 'lucide-react';
import type { BlockType } from '@smartinfo/template-engine';

const KIND_META: Record<BlockType['kind'], { icon: typeof Type; latn: string; cyrl: string }> = {
  text: { icon: Type, latn: 'Matn bloki', cyrl: 'Матн блоки' },
  metric: { icon: Hash, latn: "Ko'rsatkich bloki", cyrl: 'Кўрсаткич блоки' },
  table: { icon: TableIcon, latn: 'Jadval bloki', cyrl: 'Жадвал блоки' },
  chart: { icon: BarChart3, latn: 'Diagramma bloki', cyrl: 'Диаграмма блоки' },
  image: { icon: ImageIcon, latn: 'Rasm bloki', cyrl: 'Расм блоки' },
};

const inputClass =
  'w-full py-2 px-2.5 rounded-md border border-border bg-surface text-xs text-content outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-semibold text-content-subtle uppercase tracking-wider">{label}</label>
      {children}
    </div>
  );
}

export function BlockInspector({
  block,
  onChange,
  onDeselect,
  t,
  disabled,
}: {
  block: BlockType;
  onChange: (updates: Partial<BlockType>) => void;
  onDeselect: () => void;
  t: (latn: string, cyrl: string) => string;
  disabled?: boolean;
}) {
  const meta = KIND_META[block.kind];
  const Icon = meta.icon;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-md bg-brand-600 text-white flex items-center justify-center shrink-0">
            <Icon className="w-3 h-3" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-content truncate">{t(meta.latn, meta.cyrl)}</div>
            <div className="text-[10px] font-mono text-content-subtle truncate">{block.id}</div>
          </div>
        </div>
        <button
          onClick={onDeselect}
          className="p-1.5 rounded-md text-content-subtle hover:text-content hover:bg-overlay shrink-0 transition-colors"
          title={t('Yopish', 'Ёпиш')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {disabled && (
          <div className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-md px-3 py-2 font-medium leading-relaxed">
            {t("Tahrirlash vaqti tugagan — mazmunni faqat ko'rish mumkin.", 'Таҳрирлаш вақти тугаган — мазмунни фақат кўриш мумкин.')}
          </div>
        )}

        {block.kind === 'text' && (
          <>
            <Field label={t('Matn', 'Матн')}>
              <textarea
                rows={6}
                disabled={disabled}
                value={block.content}
                onChange={(e) => onChange({ content: e.target.value })}
                className={`${inputClass} resize-none leading-relaxed`}
              />
            </Field>
            <Field label={t('Tekislash', 'Текислаш')}>
              <select
                disabled={disabled}
                value={block.textAlign || 'left'}
                onChange={(e) => onChange({ textAlign: e.target.value as 'left' | 'center' | 'right' | 'justify' })}
                className={inputClass}
              >
                <option value="left">{t('Chapga', 'Чапга')}</option>
                <option value="center">{t('Markazga', 'Марказга')}</option>
                <option value="right">{t("O'ngga", 'Ўнгга')}</option>
                <option value="justify">{t('Kenglikka', 'Кенгликка')}</option>
              </select>
            </Field>
          </>
        )}

        {block.kind === 'metric' && (
          <>
            <Field label={t('Qiymat', 'Қиймат')}>
              <input
                disabled={disabled}
                type="text"
                value={block.value}
                onChange={(e) => onChange({ value: e.target.value })}
                className={`${inputClass} font-semibold`}
              />
            </Field>
            <Field label={t('Yorliq', 'Ёрлиқ')}>
              <input
                disabled={disabled}
                type="text"
                value={block.label}
                onChange={(e) => onChange({ label: e.target.value })}
                className={inputClass}
              />
            </Field>
          </>
        )}

        {block.kind === 'image' && (
          <Field label={t('Rasm manzili (URL)', 'Расм манзили (URL)')}>
            <input
              disabled={disabled}
              type="text"
              value={block.url}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="https://..."
              className={inputClass}
            />
            <p className="text-[10px] text-content-subtle leading-relaxed">
              {t(
                "Faqat http(s) manzillari qo'llab-quvvatlanadi. Fayl yuklash hozircha mavjud emas.",
                'Фақат http(s) манзиллари қўллаб-қувватланади. Файл юклаш ҳозирча мавжуд эмас.'
              )}
            </p>
          </Field>
        )}

        {block.kind === 'table' && (
          <Field label={t('Jadval mazmuni', 'Жадвал мазмуни')}>
            <div className="space-y-1.5 overflow-x-auto">
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${block.headers.length}, minmax(80px,1fr))` }}>
                {block.headers.map((h, hi) => (
                  <input
                    key={hi}
                    disabled={disabled}
                    type="text"
                    value={h}
                    onChange={(e) => {
                      const headers = [...block.headers];
                      headers[hi] = e.target.value;
                      onChange({ headers });
                    }}
                    className={`${inputClass} font-semibold text-[10px]`}
                  />
                ))}
              </div>
              {block.rows.map((row, ri) => (
                <div key={ri} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${block.headers.length}, minmax(80px,1fr))` }}>
                  {row.map((cell, ci) => (
                    <input
                      key={ci}
                      disabled={disabled}
                      type="text"
                      value={cell}
                      onChange={(e) => {
                        const rows = block.rows.map((r) => [...r]);
                        rows[ri][ci] = e.target.value;
                        onChange({ rows });
                      }}
                      className={`${inputClass} text-[10px]`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </Field>
        )}

        {block.kind === 'chart' && (
          <Field label={`${t('Diagramma nuqtalari', 'Диаграмма нуқталари')} (${block.chartType})`}>
            <div className="space-y-1.5">
              {block.data.map((point, pi) => (
                <div key={pi} className="flex items-center gap-1.5">
                  <input
                    disabled={disabled}
                    type="text"
                    value={point.label}
                    onChange={(e) => {
                      const data = block.data.map((d) => ({ ...d }));
                      data[pi].label = e.target.value;
                      onChange({ data });
                    }}
                    placeholder={t('Yorliq', 'Ёрлиқ')}
                    className={`${inputClass} flex-1`}
                  />
                  <input
                    disabled={disabled}
                    type="number"
                    value={point.value}
                    onChange={(e) => {
                      const data = block.data.map((d) => ({ ...d }));
                      data[pi].value = Number(e.target.value) || 0;
                      onChange({ data });
                    }}
                    placeholder={t('Qiymat', 'Қиймат')}
                    className={`${inputClass} w-20`}
                  />
                </div>
              ))}
            </div>
          </Field>
        )}
      </div>
    </div>
  );
}
