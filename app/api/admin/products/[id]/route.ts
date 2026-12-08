import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { deleteProduct, parseProductInput, saveProduct } from '@/lib/products';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const parsed = parseProductInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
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
    await deleteProduct(id);
    revalidatePath('/shop');
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete product failed', error);
    return NextResponse.json({ error: 'Could not delete the product.' }, { status: 500 });
  }
}
