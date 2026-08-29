import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const method = request.method;

  // CSRF Protection for state-changing API routes. Payme/Click call these
  // routes directly (their real paths — there is no /webhook suffix) as
  // server-to-server callbacks authenticated by their own merchant
  // key/signature, never as a browser request with cookies, so the
  // Origin/Referer check below does not apply to them.
  const webhookPaths = [
    '/api/payments/payme',
    '/api/payments/click',
  ];
  const isWebhook = webhookPaths.some(p => request.nextUrl.pathname.startsWith(p));

  if (request.nextUrl.pathname.startsWith('/api/') && !isWebhook && ['POST', 'PATCH', 'DELETE', 'PUT'].includes(method)) {
    // 1. Origin/Referer check
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const host = request.headers.get('host');

    if (origin) {
      const originUrl = new URL(origin);
      if (originUrl.host !== host) {
        return NextResponse.json({ ok: false, error: { code: 'CSRF_FAILED', message: 'Invalid Origin' } }, { status: 403 });
      }
    } else if (referer) {
      const refererUrl = new URL(referer);
      if (refererUrl.host !== host) {
        return NextResponse.json({ ok: false, error: { code: 'CSRF_FAILED', message: 'Invalid Referer' } }, { status: 403 });
      }
    } else {
      // If neither Origin nor Referer is present, block it (unless it's a server-to-server call, but ours are from browser)
      // Actually, to be safe and not break programmatic access, we can rely on a custom header.
      // But standard CSRF requires Origin/Referer to match.
      return NextResponse.json({ ok: false, error: { code: 'CSRF_FAILED', message: 'Missing Origin or Referer' } }, { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
