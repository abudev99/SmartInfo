'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';
import { TemplateRenderer, HtmlTemplateRenderer, DocumentType, SizeDimensions } from '@smartinfo/template-engine';

const MM_TO_PX = 96 / 25.4;

export interface TemplatePreviewThumbnailProps {
  content: unknown;
  className?: string;
}

// Renders the real template document at its natural physical size, then
// scales it down to fit whatever box the caller gives it (measured live via
// ResizeObserver, since these sit in a responsive grid whose column width
// isn't known ahead of time). Read-only 'preview' mode + pointer-events-none
// so the miniature page can't be scrolled/edited/clicked through — these
// thumbnails live inside <Link> cards.
export function TemplatePreviewThumbnail({ content, className }: TemplatePreviewThumbnailProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  const doc = content as DocumentType | null | undefined;

  const sizeClass = doc && 'sizeClass' in doc ? (doc.sizeClass as string) : undefined;
  const dims = (sizeClass && SizeDimensions[sizeClass]) || SizeDimensions.A4;
  const isLandscape = doc && 'orientation' in doc && doc.orientation === 'landscape';
  const naturalWidthPx = (isLandscape ? dims.height : dims.width) * MM_TO_PX;
  const naturalHeightPx = (isLandscape ? dims.width : dims.height) * MM_TO_PX;

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      setScale(Math.min(width / naturalWidthPx, height / naturalHeightPx));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [naturalWidthPx, naturalHeightPx]);

  if (!doc || !doc.type) return null;

  // TemplateRenderer stacks every slide of a presentation vertically (it's
  // built for full-deck export, not a single-page thumbnail) — sized and
  // clipped to one page's height here, that would show a cut-off blend of
  // slide 1 and the top of slide 2. A thumbnail only needs the cover slide,
  // so it's re-wrapped as a single-page 'document' with slide 1's own zones.
  const singlePageDoc: DocumentType | null =
    doc.type === 'presentation'
      ? { type: 'document', sizeClass: doc.sizeClass, orientation: doc.orientation, palette: doc.palette, zones: doc.slides?.[0]?.zones || [] }
      : doc;

  return (
    <div ref={containerRef} className={`flex items-center justify-center pointer-events-none ${className ?? ''}`}>
      <div
        style={{ width: naturalWidthPx, height: naturalHeightPx, transform: `scale(${scale})` }}
        className="shrink-0 bg-white shadow-[0_4px_24px_rgba(0,0,0,0.14)] overflow-hidden"
      >
        {singlePageDoc?.type === 'html' ? (
          <HtmlTemplateRenderer document={singlePageDoc as any} mode="preview" />
        ) : singlePageDoc ? (
          <TemplateRenderer document={singlePageDoc} mode="preview" />
        ) : null}
      </div>
    </div>
  );
}
