import { NextResponse } from 'next/server';
import { authenticate, clientIp, normaliseEmail, rateLimit, sameOrigin, startSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const body = await request.json().catch(() => null);
  const email = normaliseEmail(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });

  const ip = clientIp(request);
  const allowed = (await rateLimit(`signin:ip:${ip}`, 30, 900)) && (await rateLimit(`signin:email:${email}`, 8, 900));
  if (!allowed) return NextResponse.json({ error: 'Too many attempts. Wait 15 minutes and try again.' }, { status: 429 });

  try {
    const user = await authenticate(email, password);
    if (!user) return NextResponse.json({ error: 'That email and password don’t match.' }, { status: 401 });
    await startSession(user.id);
    return NextResponse.json({ user });
  } catch (error) {
    console.error('Sign in failed', error);
    return NextResponse.json({ error: 'Could not sign you in. Try again.' }, { status: 500 });
  }
}
