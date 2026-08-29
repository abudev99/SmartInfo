'use client';

import React from 'react';
import type { ZoneType } from '@smartinfo/template-engine';

// A transparent interaction layer drawn on top of the read-only
// TemplateRenderer output, using the exact same mm-based coordinate system
// as the blocks it renders. This lets users click a block directly on the
// canvas to select it — without touching TemplateRenderer itself (which is
// also used, unmodified, by the server-side export/preview screenshot
// pipeline, where click interactivity has no meaning).
export function SelectionOverlay({
  zones,
  selectedBlockId,
  onSelect,
}: {
  zones: ZoneType[];
  selectedBlockId: string | null;
  onSelect: (id: string) => void;
}) {
  const blocks = zones.flatMap((z) => z.blocks);

  return (
    <div className="absolute inset-0">
      {blocks.map((block) => {
        const isSelected = selectedBlockId === block.id;
        return (
          <div
            key={block.id}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(block.id);
            }}
            className="group absolute cursor-pointer"
            style={{
              left: `${block.x}mm`,
              top: `${block.y}mm`,
              width: `${block.width}mm`,
              height: `${block.height}mm`,
            }}
          >
            <div
              className={`absolute inset-0 rounded-[0.5mm] transition-colors ${
                isSelected ? 'ring-[1.5px] ring-brand-500 bg-brand-500/[0.04]' : 'ring-1 ring-transparent group-hover:ring-brand-400/50 group-hover:bg-brand-400/[0.03]'
              }`}
              style={{ outline: isSelected ? '2px solid #3b82f6' : undefined, outlineOffset: '1px' }}
            />
          </div>
        );
      })}
    </div>
  );
}
