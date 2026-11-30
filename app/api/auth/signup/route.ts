import { NextResponse } from 'next/server';
import { clientIp, createUser, rateLimit, sameOrigin, startSession, validateSignup } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  if (!(await rateLimit(`signup:${clientIp(request)}`, 10, 3600))) {
    return NextResponse.json({ error: 'Too many sign-ups from this network. Try again in an hour.' }, { status: 429 });
  }
  const parsed = validateSignup(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const user = await createUser(parsed.name, parsed.email, parsed.password);
    if (!user) return NextResponse.json({ error: 'That email already has an account. Sign in instead.' }, { status: 409 });
    await startSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('Sign up failed', error);
    return NextResponse.json({ error: 'Could not create your account. Try again.' }, { status: 500 });
  }
}
