import { NextResponse } from 'next/server';
import { getTemplates } from '@smartinfo/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let templates = await getTemplates();
    if (category && category !== 'Barchasi') {
      templates = templates.filter(t => t.category === category);
    }

    // PAYWALL INTEGRITY: Strip content if template is not free
    templates = templates.map(t => {
      if (t.isFree) return t;
      const { content, ...rest } = t;
      return rest as any;
    });

    return NextResponse.json({ ok: true, data: templates });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Shablonlarni yuklashda xatolik' } },
      { status: 500 }
    );
  }
}
