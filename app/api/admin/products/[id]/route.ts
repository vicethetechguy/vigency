import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { deleteProduct, getProduct, parseProductInput, saveProduct } from '@/lib/products';
import { stockCount } from '@/lib/spyda-stock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const parsed = parseProductInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    // Posting a hidden Spyda card needs codes first. (A live card that later sells out can still be edited.)
    const before = await getProduct(id);
    if (parsed.input.category === 'spyda' && parsed.input.published && !before?.published && (await stockCount(id)) === 0) {
      return NextResponse.json({ error: 'Generate the Spyda codes first, then post the card to the shop.' }, { status: 409 });
    }
    const product = await saveProduct(parsed.input, id);
    revalidatePath('/shop');
    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') return NextResponse.json({ error: 'This product no longer exists.' }, { status: 404 });
    console.error('Update product failed', error);
    return NextResponse.json({ error: 'Could not save the product.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const product = await getProduct(id);
    if (product?.category === 'spyda') {
      const left = await stockCount(id);
      if (left > 0) {
        return NextResponse.json(
          { error: `This card still has ${left} unsold code${left === 1 ? '' : 's'} that already work in Spyda. Hide it from the shop instead, or sell the remaining codes first.` },
          { status: 409 }
        );
      }
    }
    await deleteProduct(id);
    revalidatePath('/shop');
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete product failed', error);
    return NextResponse.json({ error: 'Could not delete the product.' }, { status: 500 });
  }
}
