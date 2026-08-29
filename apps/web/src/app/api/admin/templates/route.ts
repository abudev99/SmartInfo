import { NextResponse } from 'next/server';
import { db, getTemplates, getTemplateBySlug, addTemplate, updateTemplate, deleteTemplate, addAdminAuditLog } from '@smartinfo/db';
import { requireAdmin, isNextResponse } from '@/lib/auth';
import { validateAndSanitizeContent } from '@/lib/document-content';

export async function GET(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const skip = parseInt(searchParams.get('skip') || '0');
    const take = Math.min(parseInt(searchParams.get('take') || '50'), 100);

    const [templates, total] = await Promise.all([
      getTemplates(skip, take),
      db.template.count()
    ]);

    return NextResponse.json({ ok: true, data: templates, total });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Shablonlarni olishda xatolik' } },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { slug, title, titleCyrl, category, categoryCyrl, description, descriptionCyrl, format, price, isFree } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_FIELDS', message: 'Shablon nomi va slugi kiritilishi shart' } },
        { status: 400 }
      );
    }

    if (await getTemplateBySlug(slug)) {
      return NextResponse.json(
        { ok: false, error: { code: 'SLUG_TAKEN', message: 'Ushbu slug allaqachon band' } },
        { status: 409 }
      );
    }

    let sanitizedContent: any = null;
    if (body.content) {
      const validated = await validateAndSanitizeContent(body.content);
      if (!validated.ok) {
        return NextResponse.json({ ok: false, error: { code: 'INVALID_CONTENT', message: validated.error } }, { status: 400 });
      }
      sanitizedContent = validated.content;
    }

    const newTemplate = await addTemplate({
      slug,
      title,
      titleCyrl: titleCyrl || title,
      category: category || 'Hisobotlar',
      categoryCyrl: categoryCyrl || 'Ҳисоботлар',
      description: description || '',
      descriptionCyrl: descriptionCyrl || description || '',
      format: format || 'A4 • Vector SVG',
      price: price ? Number(price) : 0,
      isFree: isFree !== undefined ? Boolean(isFree) : (price === 0),
      content: sanitizedContent
    });

    
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'TEMPLATE_CREATED',
      targetType: 'Template',
      targetId: newTemplate.slug,
      detail: { title: newTemplate.title }
    });
    return NextResponse.json({ ok: true, data: newTemplate });

  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Shablon qo\'shishda xatolik' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const body = await request.json();
    const { slug, ...partial } = body;

    if (partial.content) {
      const validated = await validateAndSanitizeContent(partial.content);
      if (!validated.ok) {
        return NextResponse.json({ ok: false, error: { code: 'INVALID_CONTENT', message: validated.error } }, { status: 400 });
      }
      partial.content = validated.content;
    }

    const old = await getTemplateBySlug(slug);
    const updated = await updateTemplate(slug, partial);
    await addAdminAuditLog({
      adminId: admin.id,
      action: 'TEMPLATE_UPDATED',
      targetType: 'Template',
      targetId: slug,
      detail: { old, new: partial }
    });
    return NextResponse.json({ ok: true, data: updated });

  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Shablonni yangilashda xatolik' } },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin();
    if (isNextResponse(admin)) return admin;

    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    if (!slug) {
      return NextResponse.json(
        { ok: false, error: { code: 'MISSING_SLUG', message: 'Shablon slugi kiritilmadi' } },
        { status: 400 }
      );
    }

    
    try {
      await deleteTemplate(slug);
      await addAdminAuditLog({
        adminId: admin.id,
        action: 'TEMPLATE_DELETED',
        targetType: 'Template',
        targetId: slug,
        detail: {}
      });
      return NextResponse.json({ ok: true, data: { deleted: true } });
    } catch (e: any) {
      if (e.code === 'P2003') {
        return NextResponse.json({ ok: false, error: { code: 'HAS_DEPENDENTS', message: 'Ushbu shablondan foydalanilgan loyihalar mavjudligi sababli o\'chirib bo\'lmaydi.' } }, { status: 409 });
      }
      throw e;
    }

  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Shablonni o\'chirishda xatolik' } },
      { status: 500 }
    );
  }
}
