import { NextResponse } from 'next/server';
import { currentUser, rateLimit, sameOrigin } from '@/lib/auth';
import { getProduct } from '@/lib/products';
import { startProductPayment } from '@/lib/product-payments';
import { stockCount } from '@/lib/spyda-stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Starts Paystack checkout for a shop product. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to buy this.' }, { status: 401 });
  if (!(await rateLimit(`shop:${user.id}`, 20, 3600))) {
    return NextResponse.json({ error: 'Too many checkout attempts. Try again later.' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const productId = typeof body?.productId === 'string' ? body.productId : '';
  try {
    const product = productId ? await getProduct(productId) : null;
    if (!product || !product.published) return NextResponse.json({ error: 'This product is not available.' }, { status: 404 });
    if (product.soldOut) return NextResponse.json({ error: 'This product is sold out.' }, { status: 409 });
    if (product.category === 'spyda' && (await stockCount(product.id)) === 0) {
      return NextResponse.json({ error: 'This Spyda card is sold out.' }, { status: 409 });
    }
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    return NextResponse.json(await startProductPayment({ product, user, origin }));
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_CONFIGURED') {
      return NextResponse.json({ error: 'Payments are not set up yet. Please contact Vigency.' }, { status: 503 });
    }
    console.error('Shop checkout failed', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not start checkout.' }, { status: 502 });
  }
}
