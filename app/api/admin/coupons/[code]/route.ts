import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { deleteCoupon, normalizeCode, setCouponStatus } from '@/lib/coupons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ code: string }> };

/** Switch a code off or back on. */
export async function PATCH(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const code = normalizeCode(decodeURIComponent((await params).code));
  const body = await request.json().catch(() => ({}));
  if (!code || (body?.status !== 'active' && body?.status !== 'disabled')) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const coupon = await setCouponStatus(code, body.status);
  return coupon ? NextResponse.json({ coupon }) : NextResponse.json({ error: 'Code not found.' }, { status: 404 });
}

export async function DELETE(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const code = normalizeCode(decodeURIComponent((await params).code));
  if (!code) return NextResponse.json({ error: 'Bad request.' }, { status: 400 });
  const result = await deleteCoupon(code);
  if (result === 'used') return NextResponse.json({ error: 'This code has been used, so it stays as a record. Switch it off instead.' }, { status: 409 });
  return NextResponse.json({ ok: true });
}
