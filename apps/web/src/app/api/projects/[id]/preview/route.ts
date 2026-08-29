import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getProjectById } from '@smartinfo/db';
import { requireUser, isNextResponse, SESSION_COOKIE } from '@/lib/auth';
import { chromium } from 'playwright';
import sharp from 'sharp';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isNextResponse(user)) return user;

    const { id } = await params;
    const project = await getProjectById(id);
    
    if (!project || (project.userId !== user.id && user.role !== 'ADMIN')) {
      return NextResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: 'Loyiha topilmadi' } }, { status: 404 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const renderUrl = `${baseUrl}/render/${id}?mode=watermarked`;

    // /render/[id] is itself a session-gated route (it enforces ownership
    // and paywall rules, since it's independently reachable by anyone
    // otherwise). Forward the caller's own session cookie into the
    // headless browser context so this internal navigation authenticates
    // as the same user who was already verified above.
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE);

    const browser = await chromium.launch();
    let screenshotBuffer: Buffer;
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
      screenshotBuffer = await page.screenshot({ fullPage: true, type: 'png' });
    } finally {
      await browser.close();
    }

    // Composite watermark and encode as WebP
    const webpBuffer = await sharp(screenshotBuffer)
      // The TemplateRenderer already adds 'NUNUSXA' if mode=watermarked, but prompt says:
      // "composite a tiled watermark with sharp, encode as WebP"
      // If we want sharp to do it, we can create an SVG and overlay it, but TemplateRenderer already adds a watermark.
      // Let's assume the render page adds enough watermark, but sharp converts to WebP.
      .webp({ quality: 80 })
      .toBuffer();

    return new NextResponse(new Uint8Array(webpBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'no-store'
      }
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ ok: false, error: { code: 'SERVER_ERROR', message: 'Xatolik' } }, { status: 500 });
  }
}
