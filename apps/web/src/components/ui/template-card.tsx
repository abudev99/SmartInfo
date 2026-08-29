'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card } from './card';
import { Badge } from './badge';

export interface TemplateCardProps {
  title: string;
  category?: string;
  price?: number;
  isFree?: boolean;
  kind?: string;
  fieldCount?: number;
  slug?: string;
  widthMm?: number;
  heightMm?: number;
  previewUrl?: string;
  href?: string;
}

export function TemplateCard({ title, category, price, isFree, kind = 'ONEPAGER', fieldCount, slug, widthMm, heightMm, previewUrl, href }: TemplateCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const linkHref = href ?? (slug ? `/qoliplar/${slug}` : '#');

  return (
    <Link 
      href={linkHref}
      className="block outline-none rounded-xl focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
    >
      <Card className="relative h-full transition-colors duration-[120ms] group">

        
        <div className="relative mb-[16px] aspect-[1/1.414] w-full bg-surface p-[12px] flex items-center justify-center overflow-hidden rounded-lg">
          {previewUrl ? (
            <img src={previewUrl} alt={title} className="max-h-full max-w-full object-contain" />
          ) : (
            <div className="text-[12px] text-content-subtle font-sans">Maket</div>
          )}
        </div>
        
        <div className="flex flex-col gap-[8px]">
          <div className="flex items-start justify-between gap-[8px]">
            <h3 className="text-[15px] font-medium text-content line-clamp-2">{title}</h3>
            {isFree || price === 0 ? (
              <Badge variant="success">Bepul</Badge>
            ) : price ? (
              <span className="font-sans text-[13px] text-content whitespace-nowrap">{price.toLocaleString()} so'm</span>
            ) : null}
          </div>
          
          <div className="flex items-center justify-between text-[12px] text-content-subtle">
            <span>{category || kind}</span>
            {widthMm && heightMm ? (
              <span className="font-sans">{widthMm}×{heightMm} mm</span>
            ) : fieldCount ? (
              <span className="font-sans">{fieldCount} ta maydon</span>
            ) : null}
          </div>
        </div>
      </Card>
    </Link>
  );
}
