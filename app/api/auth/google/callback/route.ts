import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { startSession, upsertGoogleUser } from '@/lib/auth';
import { fetchGoogleProfile, googleConfigured, OAUTH_COOKIE, redirectUri, safeNext, siteOrigin } from '@/lib/google-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Google sends people back here. Checks the state, signs them in and returns them to where they started. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = siteOrigin(request);
  const jar = await cookies();
  const raw = jar.get(OAUTH_COOKIE)?.value;
  jar.delete({ name: OAUTH_COOKIE, path: '/api/auth/google' });

  let saved: { state?: string; next?: string } = {};
  try {
    saved = raw ? JSON.parse(raw) : {};
  } catch {
    /* ignore */
  }
  const next = safeNext(saved.next);
  const fail = (code: string) => NextResponse.redirect(`${origin}/signin?error=${code}&next=${encodeURIComponent(next)}`);

  if (!googleConfigured()) return fail('not_configured');
  if (url.searchParams.get('error')) return fail('cancelled');

  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  const valid =
    saved.state &&
    state.length === saved.state.length &&
    crypto.timingSafeEqual(Buffer.from(state), Buffer.from(saved.state));
  if (!valid || !code) return fail('expired');

  try {
    const profile = await fetchGoogleProfile(code, redirectUri(request));
    const user = await upsertGoogleUser(profile);
    await startSession(user.id);
    return NextResponse.redirect(`${origin}${next}`);
  } catch (error) {
    console.error('Google sign-in failed', error);
    return fail('google_failed');
  }
}
