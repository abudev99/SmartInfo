import React from 'react';
import { DocumentType, BlockType, SizeDimensions } from '../schema';

export interface TemplateRendererProps {
  document: DocumentType;
  mode: 'edit' | 'preview' | 'export' | 'watermarked';
}

const renderBlock = (block: BlockType, palette: Record<string, string>) => {
  const color = palette[block.kind !== 'image' ? block.colorRole : ''] || '#000000';

  const style: React.CSSProperties = {
    position: 'absolute',
    left: `${block.x}mm`,
    top: `${block.y}mm`,
    width: `${block.width}mm`,
    height: `${block.height}mm`,
    color: color,
    overflow: 'hidden',
    boxSizing: 'border-box',
    margin: 0,
    padding: 0
  };

  switch (block.kind) {
    case 'text':
      return (
        <div key={block.id} style={{ 
          ...style, 
          fontSize: `${block.fontSize}mm`, 
          textAlign: block.textAlign || 'left',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          lineHeight: 1.3
        }}>
          {block.content}
        </div>
      );
    case 'metric':
      return (
        <div key={block.id} style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ fontSize: `${block.height * 0.2}mm`, opacity: 0.8 }}>{block.label}</div>
          <div style={{ fontSize: `${block.height * 0.5}mm`, fontWeight: 'bold' }}>{block.value}</div>
        </div>
      );
    case 'image':
      return (
        <div key={block.id} style={style} suppressHydrationWarning>
          <img src={block.url} alt={block.alt || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} suppressHydrationWarning />
        </div>
      );
    case 'table':
      return (
        <div key={block.id} style={style}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: `${block.height * 0.1}mm` }}>
            <thead>
              <tr>
                {block.headers.map((h, i) => <th key={i} style={{ borderBottom: `0.5mm solid ${color}`, textAlign: 'left', padding: '1mm' }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => <td key={j} style={{ padding: '1mm' }}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'chart': {
      // Very simple inline SVG bar chart
      const maxVal = Math.max(...block.data.map(d => d.value), 1);
      return (
        <div key={block.id} style={style}>
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            {block.data.map((d, i) => {
              const barWidth = 100 / block.data.length;
              const barHeight = (d.value / maxVal) * 80;
              return (
                <g key={i}>
                  <rect
                    x={i * barWidth + barWidth * 0.1}
                    y={100 - barHeight - 10}
                    width={barWidth * 0.8}
                    height={barHeight}
                    fill={color}
                  />
                  <text
                    x={i * barWidth + barWidth * 0.5}
                    y={98}
                    fontSize="6"
                    textAnchor="middle"
                    fill={color}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      );
    }
  }
};

const Watermark: React.FC = () => (
  <div style={{
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    pointerEvents: 'none',
    opacity: 0.15,
    fontSize: '20mm',
    fontWeight: 'bold',
    transform: 'rotate(-45deg)'
  }}>
    NAMUNA
  </div>
);

const PageWrapper: React.FC<{
  width: number;
  height: number;
  mode: string;
  palette: Record<string, string>;
  children: React.ReactNode;
}> = ({ width, height, mode, palette, children }) => (
  <div
    style={{
      position: 'relative',
      width: `${width}mm`,
      height: `${height}mm`,
      backgroundColor: palette?.background || '#ffffff',
      overflow: 'hidden',
      boxSizing: 'border-box'
    }}
  >
    {mode === 'watermarked' && <Watermark />}
    {children}
  </div>
);

export const TemplateRenderer: React.FC<TemplateRendererProps> = ({ document, mode }) => {
  const baseSize = SizeDimensions[document?.sizeClass as string] || { width: 210, height: 297 };
  const isLandscape = document?.orientation === 'landscape';
  
  const width = isLandscape ? baseSize.height : baseSize.width;
  const height = isLandscape ? baseSize.width : baseSize.height;

  if (document?.type === 'presentation') {
    return (
      <div className={`template-renderer mode-${mode}`} style={{ display: 'flex', flexDirection: 'column', gap: '10mm', alignItems: 'center' }}>
        {(document.slides || []).map((slide) => (
          <PageWrapper key={slide.id} width={width} height={height} mode={mode} palette={document.palette || {}}>
            {(slide.zones || []).map(zone => (
              <div key={zone.name} className={`zone-${zone.name}`}>
                {(zone.blocks || []).map(block => renderBlock(block, document.palette || {}))}
              </div>
            ))}
          </PageWrapper>
        ))}
      </div>
    );
  }

  if (document?.type === 'document') {
    return (
      <div className={`template-renderer mode-${mode}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <PageWrapper width={width} height={height} mode={mode} palette={document.palette || {}}>
          {(document.zones || []).map(zone => (
            <div key={zone.name} className={`zone-${zone.name}`}>
              {(zone.blocks || []).map(block => renderBlock(block, document.palette || {}))}
            </div>
          ))}
        </PageWrapper>
      </div>
    );
  }

  return null;
};
