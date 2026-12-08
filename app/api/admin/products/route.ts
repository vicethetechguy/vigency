import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { listProducts, parseProductInput, saveProduct } from '@/lib/products';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ products: await listProducts() });
  } catch (error) {
    console.error('List products failed', error);
    return NextResponse.json({ error: 'Could not load products. Check the database in Settings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = parseProductInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const product = await saveProduct(parsed.input);
    revalidatePath('/shop');
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error('Create product failed', error);
    return NextResponse.json({ error: 'Could not save the product.' }, { status: 500 });
  }
}
