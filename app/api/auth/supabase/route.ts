import { NextResponse } from 'next/server';
import { clientIp, rateLimit, sameOrigin, startSession, upsertAuthUser } from '@/lib/auth';
import { verifySupabaseToken } from '@/lib/supabase-verify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Exchanges a Supabase access token for a Vigency session cookie.
 * The token is checked with Supabase, so it can't be forged in the browser.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  if (!(await rateLimit(`auth-exchange:${clientIp(request)}`, 40, 600))) {
    return NextResponse.json({ error: 'Too many attempts. Wait a few minutes and try again.' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const accessToken = typeof body?.accessToken === 'string' ? body.accessToken : '';

  try {
    const identity = await verifySupabaseToken(accessToken);
    if (!identity) {
      return NextResponse.json({ error: 'We couldn’t confirm your sign-in. If you just signed up, confirm your email first.' }, { status: 401 });
    }
    const user = await upsertAuthUser({ provider: 'supabase', sub: identity.id, email: identity.email, name: identity.name });
    await startSession(user.id);
    return NextResponse.json({ user });
  } catch (error) {
    console.error('Supabase session exchange failed', error);
    return NextResponse.json({ error: 'Could not sign you in. Try again.' }, { status: 500 });
  }
}
