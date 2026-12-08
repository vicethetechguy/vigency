import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { getProduct } from '@/lib/products';
import { generateStock, listStock, MAX_CODES_PER_BATCH } from '@/lib/spyda-stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** The card's codes: available to sell, and already sold. */
export async function GET(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    return NextResponse.json(await listStock(id), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('List Spyda stock failed', error);
    return NextResponse.json({ error: 'Could not load the codes.' }, { status: 500 });
  }
}

/** { count } generates that many real codes with Spyda and adds them to the card's stock. */
export async function POST(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const count = Math.round(Number(body?.count) || 1);
  if (count < 1 || count > MAX_CODES_PER_BATCH) {
    return NextResponse.json({ error: `Generate between 1 and ${MAX_CODES_PER_BATCH} codes at a time.` }, { status: 400 });
  }
  try {
    const product = await getProduct(id);
    if (!product || product.category !== 'spyda' || !product.creditAmount) {
      return NextResponse.json({ error: 'Save the Spyda card with its credit amount first.' }, { status: 400 });
    }
    const result = await generateStock(id, product.creditAmount, count);
    revalidatePath('/shop');
    if (!result.codes.length) {
      return NextResponse.json(
        { error: 'Spyda didn’t create any codes. Check SPYDA_SUPABASE_URL and SPYDA_SUPABASE_SERVICE_ROLE_KEY are set, and that Spyda accepts this credit amount.' },
        { status: 502 }
      );
    }
    return NextResponse.json({ ...result, ...(await listStock(id)) }, { status: 201 });
  } catch (error) {
    console.error('Generate Spyda stock failed', error);
    return NextResponse.json({ error: 'Could not generate codes. Try again.' }, { status: 500 });
  }
}
