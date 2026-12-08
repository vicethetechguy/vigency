import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { listOrders } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ orders: await listOrders() });
  } catch (error) {
    console.error('List orders failed', error);
    return NextResponse.json({ error: 'Could not load orders. Check the database in Settings.' }, { status: 500 });
  }
}
