import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { getOrder, saveOrder } from '@/lib/orders';
import { fulfilOrder } from '@/lib/product-payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * { action: "deliver", note } marks an order delivered with a message the buyer sees on their dashboard.
 * { action: "retry" } tries automatic delivery again (e.g. a Spyda code that failed to generate).
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ ref: string }> }) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { ref } = await params;
  const body = await request.json().catch(() => null);
  try {
    const order = await getOrder(ref);
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (body?.action === 'retry') return NextResponse.json({ order: await fulfilOrder(order) });
    if (body?.action === 'deliver') {
      const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 1000) : '';
      order.note = note || order.note;
      order.status = 'delivered';
      order.deliveredAt = Date.now();
      await saveOrder(order);
      return NextResponse.json({ order });
    }
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (error) {
    console.error('Update order failed', error);
    return NextResponse.json({ error: 'Could not update the order.' }, { status: 500 });
  }
}
