import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/auth';
import { googleAuthUrl, googleConfigured, newState, OAUTH_COOKIE, redirectUri, safeNext, siteOrigin } from '@/lib/google-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Sends the visitor to Google's account chooser. ?next= is where they return afterwards. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get('next'));
  const origin = siteOrigin(request);

  if (!googleConfigured()) {
    return NextResponse.redirect(`${origin}/signin?error=not_configured&next=${encodeURIComponent(next)}`);
  }
  if (!(await rateLimit(`oauth:${clientIp(request)}`, 30, 600))) {
    return NextResponse.redirect(`${origin}/signin?error=too_many&next=${encodeURIComponent(next)}`);
  }

  const state = newState();
  const res = NextResponse.redirect(googleAuthUrl(state, redirectUri(request)));
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth/google',
    maxAge: 600,
  });
  return res;
}
