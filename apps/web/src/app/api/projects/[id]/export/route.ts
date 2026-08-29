import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getProjectById, getTemplateBySlug } from '@smartinfo/db';
import { requireUser, isNextResponse, SESSION_COOKIE } from '@/lib/auth';
import { chromium } from 'playwright';
import { SizeDimensions } from '@smartinfo/template-engine';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { id } = await params;
    const project = await getProjectById(id);
    
    if (!project || (project.userId !== user.id && user.role !== 'ADMIN')) {
      return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') === 'png' ? 'png' : 'pdf';

    // PAYWALL INTEGRITY: check if paid or free
    const template = await getTemplateBySlug(project.templateSlug);
    const isFree = template?.isFree;
    
    if (!isFree && !project.paidAt) {
      return NextResponse.json({ ok: false, error: { code: 'PAYMENT_REQUIRED', message: 'Loyiha uchun to\'lov qilinmagan' } }, { status: 403 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const renderUrl = `${baseUrl}/render/${id}?mode=export`;

    // /render/[id] enforces its own ownership + paywall check — forward the
    // caller's session cookie so this internal navigation authenticates as
    // the same user already verified above (see PROMPT B.5's paywall rule).
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE);

    const browser = await chromium.launch();
    let buffer: Buffer;
    let contentType: string;
    try {
      const context = await browser.newContext();
      if (sessionCookie) {
        await context.addCookies([{
          name: SESSION_COOKIE,
          value: sessionCookie.value,
          url: baseUrl,
          httpOnly: true,
          sameSite: 'Lax',
        }]);
      }
      const page = await context.newPage();

      await page.goto(renderUrl, { waitUntil: 'networkidle' });

      const projectContent: any = project.content;
      const sizeClass = projectContent?.sizeClass || 'A4';
      const dimensions = SizeDimensions[sizeClass] || SizeDimensions.A4;
      const isLandscape = projectContent?.orientation === 'landscape';

      const printWidth = isLandscape ? dimensions.height : dimensions.width;
      const printHeight = isLandscape ? dimensions.width : dimensions.height;

      if (format === 'png') {
        buffer = await page.screenshot({ fullPage: true, type: 'png' });
        contentType = 'image/png';
      } else {
        buffer = await page.pdf({ printBackground: true, width: `${printWidth}mm`, height: `${printHeight}mm` });
        contentType = 'application/pdf';
      }
    } finally {
      await browser.close();
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="export-${id}.${format}"`,
        'Cache-Control': 'no-store'
      }
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
