import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { clientIp, currentUser, rateLimit, sameOrigin } from '@/lib/auth';
import { redeemCoupon } from '@/lib/coupons';
import { StorageError } from '@/lib/redis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A signed-in learner redeems a coupon code bought from a Vigency admin. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to redeem a code.' }, { status: 401 });
  // Slows down anyone guessing codes.
  if (!(await rateLimit(`redeem:${user.id}`, 10, 600)) || !(await rateLimit(`redeem-ip:${clientIp(request)}`, 30, 600))) {
    return NextResponse.json({ error: 'Too many tries. Wait a few minutes and try again.' }, { status: 429 });
  }
  const body = await request.json().catch(() => ({}));
  try {
    const result = await redeemCoupon(String(body?.code ?? ''), user);
    if (!result.ok) return NextResponse.json({ error: result.reason }, { status: 400 });
    revalidatePath('/shop');
    return NextResponse.json({ ok: true, kind: result.kind, title: result.title, delivered: result.order ? result.order.status === 'delivered' : true });
  } catch (error) {
    console.error('Redeem failed', error);
    const message = error instanceof StorageError ? 'Vigency is having trouble right now. Try again in a minute.' : 'Could not redeem this code. Try again.';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
