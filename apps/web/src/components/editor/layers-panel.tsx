'use client';

import React from 'react';
import { Type, Hash, Table as TableIcon, BarChart3, Image as ImageIcon, Layers } from 'lucide-react';
import type { BlockType, ZoneType } from '@smartinfo/template-engine';

const KIND_ICON: Record<BlockType['kind'], typeof Type> = {
  text: Type,
  metric: Hash,
  table: TableIcon,
  chart: BarChart3,
  image: ImageIcon,
};

function previewText(block: BlockType, t: (latn: string, cyrl: string) => string): string {
  switch (block.kind) {
    case 'text':
      return block.content?.trim() || t('(bo\'sh matn)', '(бўш матн)');
    case 'metric':
      return `${block.label}: ${block.value}`;
    case 'table':
      return block.headers.join(' • ');
    case 'chart':
      return `${block.chartType} • ${block.data.length} ${t('nuqta', 'нуқта')}`;
    case 'image':
      return block.url || t('(manzil kiritilmagan)', '(манзил киритилмаган)');
  }
}

export function LayersPanel({
  zones,
  selectedBlockId,
  onSelect,
  t,
}: {
  zones: ZoneType[];
  selectedBlockId: string | null;
  onSelect: (id: string) => void;
  t: (latn: string, cyrl: string) => string;
}) {
  const items = zones.flatMap((z) => z.blocks.map((block) => ({ zoneName: z.name, block })));

  if (items.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-content-subtle flex flex-col items-center gap-2">
        <Layers className="w-4 h-4" />
        {t('Bu sahifada bloklar topilmadi', 'Бу саҳифада блоклар топилмади')}
      </div>
    );
  }

  return (
    <div className="p-2.5 space-y-0.5">
      {items.map(({ zoneName, block }) => {
        const Icon = KIND_ICON[block.kind];
        const isSelected = selectedBlockId === block.id;
        return (
          <button
            key={block.id}
            onClick={() => onSelect(block.id)}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
              isSelected ? 'bg-brand-600/15 ring-1 ring-brand-500/40' : 'hover:bg-overlay'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                isSelected ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'bg-overlay text-content-subtle'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] font-semibold text-content-subtle uppercase tracking-wider">{zoneName}</div>
              <div className={`text-xs truncate ${isSelected ? 'text-content font-semibold' : 'text-content-muted'}`}>{previewText(block, t)}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
