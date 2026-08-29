import React from 'react';
import { getProjectById, getTemplateBySlug } from '@smartinfo/db';
import { TemplateRenderer, HtmlTemplateRenderer, DocumentType, SizeDimensions } from '@smartinfo/template-engine';
import { getSessionUser } from '@/lib/auth';

// Internal rendering surface for the export/preview pipeline (Playwright
// navigates here to screenshot/print). It must enforce the exact same
// authorization and paywall rules as the API routes that call it, because
// it is itself a normal, publicly routable Next.js page — anyone who
// guesses or is handed a project id can otherwise load it directly and
// see the full, unwatermarked document, bypassing payment entirely.
export default async function RenderPage({ params, searchParams }: { params: Promise<{ id: string }>, searchParams: Promise<{ mode?: string }> }) {
  const { id } = await params;
  const { mode: rawMode } = await searchParams;
  const mode: 'preview' | 'watermarked' | 'export' =
    rawMode === 'export' || rawMode === 'watermarked' ? rawMode : 'preview';

  const [user, project] = await Promise.all([
    getSessionUser(),
    getProjectById(id),
  ]);

  // Same "not found" for missing vs. unauthorized — never confirm whether
  // a project id exists to a caller who isn't allowed to see it.
  if (!project || !user || (project.userId !== user.id && user.role !== 'ADMIN')) {
    return <div>Loyiha topilmadi</div>;
  }

  // Watermarked trial mode is the only mode allowed before payment.
  // Preview (default) and export modes show the real, unwatermarked
  // document and require the same paywall check as the export API route.
  if (mode !== 'watermarked') {
    const template = await getTemplateBySlug(project.templateSlug);
    const isFree = template?.isFree ?? false;
    if (!isFree && !project.paidAt) {
      return <div>To&apos;lov talab qilinadi</div>;
    }
  }

  if (!project.content) {
    return <div>Loyiha mazmuni topilmadi</div>;
  }

  const doc = project.content as unknown as DocumentType;
  const sizeClass = doc.sizeClass as string;
  
  // Calculate explicit dimensions for HTML so Playwright renders it at the exact physical size
  const printWidth = doc.orientation === 'landscape' 
    ? (SizeDimensions[sizeClass]?.height || 297) 
    : (SizeDimensions[sizeClass]?.width || 210);
    
  const printHeight = doc.orientation === 'landscape' 
    ? (SizeDimensions[sizeClass]?.width || 210) 
    : (SizeDimensions[sizeClass]?.height || 297);

  return (
    <div style={{ margin: 0, padding: 0, width: '100%', height: '100%', overflow: 'hidden' }}>
      {doc.type === 'html' ? (
        <div style={{ width: `${printWidth}mm`, height: `${printHeight}mm`, overflow: 'hidden' }}>
          <HtmlTemplateRenderer document={doc as any} mode={mode} />
        </div>
      ) : (
        <TemplateRenderer document={doc} mode={mode} />
      )}
    </div>
  );
}
