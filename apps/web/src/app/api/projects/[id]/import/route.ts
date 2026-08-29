import { NextResponse } from 'next/server';
import { getProjectById, updateProject } from '@smartinfo/db';
import { requireUser, isNextResponse } from '@/lib/auth';
import { validateAndSanitizeContent } from '@/lib/document-content';
import * as mammoth from 'mammoth';
import * as xlsx from 'xlsx';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { id } = await params;
    const project = await getProjectById(id);

    if (!project || (project.userId !== user.id && user.role !== 'ADMIN')) {
      return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } }, { status: 404 });
    }

    // PAYWALL INTEGRITY: same rule as a manual content edit (see
    // /api/projects/[id] PATCH) — an unpaid project must never accept a
    // content write, and a paid project stops accepting them once its
    // 24-hour edit window has closed.
    if (!project.paidAt) {
      return NextResponse.json({ ok: false, error: { code: 'PAYMENT_REQUIRED', message: 'Loyiha uchun to\'lov qilinmagan' } }, { status: 403 });
    }
    if (project.editableUntil && new Date(project.editableUntil).getTime() < Date.now()) {
      return NextResponse.json({ ok: false, error: { code: 'EDIT_WINDOW_CLOSED', message: 'Tahrirlash vaqti tugagan (24 soat o\'tgan)' } }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ ok: false, error: { code: 'MISSING_FILE', message: 'Fayl yuklanmadi' } }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let importedText = '';
    const metrics: { label: string; value: string }[] = [];

    if (file.name.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer });
      importedText = result.value;
    } else if (file.name.endsWith('.xlsx')) {
      const workbook = xlsx.read(buffer, { type: 'buffer' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = xlsx.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      json.forEach(row => {
        if (row && row.length >= 2) {
          // Assume column 1 is label, column 2 is value
          metrics.push({ label: String(row[0]), value: String(row[1]) });
        }
      });
    } else {
      return NextResponse.json({ ok: false, error: { code: 'UNSUPPORTED_FORMAT', message: 'Faqat .docx va .xlsx formatlari qo\'llab-quvvatlanadi' } }, { status: 400 });
    }

    // Update content. A document is either a single-page document (zones
    // live at the top level) or a presentation (zones live inside each
    // slide) — normalize to a flat list of zones so both shapes are
    // handled, instead of only ever matching presentations.
    const content: any = project.content ? JSON.parse(JSON.stringify(project.content)) : {};

    const zones: any[] = content.type === 'presentation'
      ? (content.slides || []).flatMap((slide: any) => slide.zones || [])
      : (content.zones || []);

    for (const zone of zones) {
      for (const block of zone.blocks || []) {
        if (block.kind === 'text' && importedText) {
          block.content = (block.content || '') + '\n\n' + importedText;
          importedText = ''; // Only append to the first text block found
        }
        if (block.kind === 'metric' && metrics.length > 0) {
          const metric = metrics.shift();
          if (metric) {
            block.value = metric.value;
            block.label = metric.label;
          }
        }
      }
    }

    const validated = await validateAndSanitizeContent(content);
    if (!validated.ok) {
      return NextResponse.json({ ok: false, error: { code: 'INVALID_CONTENT', message: validated.error } }, { status: 400 });
    }

    const updated = await updateProject(id, { content: validated.content });

    return NextResponse.json({ ok: true, data: { message: 'Muvaffaqiyatli import qilindi', project: updated } });
  } catch (err) {
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
