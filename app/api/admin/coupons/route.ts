import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { listBootcamps } from '@/lib/bootcamps';
import { createCoupons, listCoupons, MAX_CODES_PER_BATCH, MAX_USES_PER_CODE, type CouponKind } from '@/lib/coupons';
import { listProducts } from '@/lib/products';
import { CATEGORY_LABEL } from '@/lib/product-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Coupons plus everything a coupon can unlock (for the admin's search). */
export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const [coupons, products, courses] = await Promise.all([listCoupons(), listProducts(), listBootcamps()]);
    const targets = [
      ...courses.map((b) => ({ kind: 'course' as const, id: b.id, title: b.title, price: b.price, label: 'Course', live: b.status !== 'draft' })),
      ...products.map((p) => ({ kind: 'product' as const, id: p.id, title: p.title, price: p.price, label: CATEGORY_LABEL[p.category], live: p.published })),
    ];
    return NextResponse.json({ coupons, targets });
  } catch (error) {
    console.error('List coupons failed', error);
    return NextResponse.json({ error: 'Could not load coupons. Check the database in Settings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const kind: CouponKind | null = body?.kind === 'course' || body?.kind === 'product' ? body.kind : null;
  const targetId = typeof body?.targetId === 'string' ? body.targetId.slice(0, 100) : '';
  const count = Math.floor(Number(body?.count));
  const maxUses = Math.floor(Number(body?.maxUses ?? 1));
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 200) : '';
  const batchId = typeof body?.batchId === 'string' ? body.batchId : undefined;
  if (!kind || !targetId) return NextResponse.json({ error: 'Pick a product or course for the codes.' }, { status: 400 });
  if (!(count >= 1 && count <= MAX_CODES_PER_BATCH)) return NextResponse.json({ error: `Make between 1 and ${MAX_CODES_PER_BATCH} codes at a time.` }, { status: 400 });
  if (!(maxUses >= 1 && maxUses <= MAX_USES_PER_CODE)) return NextResponse.json({ error: `Each code can be used 1 to ${MAX_USES_PER_CODE} times.` }, { status: 400 });
  try {
    const coupons = await createCoupons({ kind, targetId, count, maxUses, note, batchId });
    return NextResponse.json({ coupons }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'TARGET_NOT_FOUND') return NextResponse.json({ error: 'That product or course no longer exists.' }, { status: 404 });
    console.error('Create coupons failed', error);
    return NextResponse.json({ error: 'Could not create the codes. Try again.' }, { status: 500 });
  }
}
