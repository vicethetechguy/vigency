import { getUser } from './auth';
import { redisCommand } from './redis';
import { createOrder, getOrder, saveOrder, type Order } from './orders';
import { getProduct, type Product } from './products';
import { generateSpydaCoupon } from './spyda';
import { takeCode } from './spyda-stock';

/**
 * Paystack checkout for shop products. The price always comes from the
 * stored product, and every payment is re-checked with Paystack's verify API
 * before an order is created. Delivery then happens automatically where it can:
 * Spyda codes are generated, download links are unlocked, and digital tools
 * wait for the admin to deliver them.
 */

export const SHOP_PRODUCT = 'vigency_product';

export async function startProductPayment(opts: {
  product: Product;
  user: { id: string; email: string; name: string };
  origin: string;
}): Promise<{ authorizationUrl: string }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error('NOT_CONFIGURED');
  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: opts.user.email,
      amount: Math.round(opts.product.price * 100),
      currency: 'NGN',
      callback_url: `${opts.origin}/dashboard?bought=${encodeURIComponent(opts.product.id)}`,
      metadata: {
        product_type: SHOP_PRODUCT,
        product_id: opts.product.id,
        user_id: opts.user.id,
        full_name: opts.user.name,
        custom_fields: [{ display_name: 'Product', variable_name: 'product', value: opts.product.title }],
      },
    }),
  });
  const data = (await res.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string } };
  if (!res.ok || !data.status || !data.data?.authorization_url) throw new Error(data.message || 'Could not start the secure checkout.');
  return { authorizationUrl: data.data.authorization_url };
}

/** Tries to deliver a paid order automatically. Safe to call again (e.g. admin "retry"). */
export async function fulfilOrder(order: Order): Promise<Order> {
  if (order.status === 'delivered') return order;
  if (order.delivery === 'spyda_code') {
    // Only one request may generate the code (the redirect and the webhook can arrive together).
    const lock = await redisCommand(['SET', `order:lock:${order.reference}`, '1', 'NX', 'EX', 60]);
    if (lock !== 'OK') return (await getOrder(order.reference)) ?? order;
    order = (await getOrder(order.reference)) ?? order;
    if (order.status === 'delivered') return order;
    // First a code from the card's stock (generated earlier by the admin); if the stock ran out, ask Spyda for a new one.
    const fromStock = await takeCode(order.productId).catch(() => null);
    if (fromStock) {
      order.code = fromStock;
    } else {
      const product = await getProduct(order.productId);
      if (product?.creditAmount) {
        try {
          order.code = (await generateSpydaCoupon(product.creditAmount, product.creditKind ?? 'ai')).code;
        } catch (error) {
          console.error('Spyda code generation failed for order', order.reference, error);
        }
      }
    }
    if (order.code) {
      order.status = 'delivered';
      order.deliveredAt = Date.now();
    }
  } else if (order.delivery === 'download' && order.downloadUrl) {
    order.status = 'delivered';
    order.deliveredAt = Date.now();
  }
  await saveOrder(order);
  return order;
}

type Tx = {
  status?: string;
  amount?: number;
  currency?: string;
  paid_at?: string;
  metadata?: { product_type?: string; product_id?: string; user_id?: string } | string;
};

/** Confirms a product payment with Paystack, creates the order once and delivers what it can. */
export async function confirmProductPayment(
  reference: string,
  expectedUserId?: string
): Promise<{ ok: true; order: Order } | { ok: false; reason: string }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return { ok: false, reason: 'Payment is not configured.' };
  if (!/^[\w-]{6,100}$/.test(reference)) return { ok: false, reason: 'Invalid payment reference.' };

  const existing = await getOrder(reference);
  if (existing) {
    if (expectedUserId && existing.userId !== expectedUserId) return { ok: false, reason: 'This payment belongs to another account.' };
    return { ok: true, order: existing.status === 'delivered' ? existing : await fulfilOrder(existing) };
  }

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; data?: Tx };
  const tx = body.data;
  if (!res.ok || !body.status || !tx) return { ok: false, reason: 'We could not confirm this payment yet.' };
  if (tx.status !== 'success') return { ok: false, reason: 'This payment was not completed.' };

  let meta = tx.metadata;
  if (typeof meta === 'string') {
    try {
      meta = JSON.parse(meta);
    } catch {
      meta = undefined;
    }
  }
  const m = meta as { product_type?: string; product_id?: string; user_id?: string } | undefined;
  if (m?.product_type !== SHOP_PRODUCT || !m.product_id || !m.user_id) return { ok: false, reason: 'This payment is not for a shop product.' };
  if (expectedUserId && m.user_id !== expectedUserId) return { ok: false, reason: 'This payment belongs to another account.' };

  const [product, user] = await Promise.all([getProduct(m.product_id), getUser(m.user_id)]);
  if (!product || !user) return { ok: false, reason: 'The product or account no longer exists.' };
  if (tx.currency !== 'NGN' || Number(tx.amount) < Math.round(product.price * 100)) {
    return { ok: false, reason: 'The amount paid does not match the price.' };
  }

  const order: Order = {
    reference,
    userId: user.id,
    name: user.name,
    email: user.email,
    productId: product.id,
    productTitle: product.title,
    category: product.category,
    delivery: product.delivery,
    amountNGN: Number(tx.amount) / 100,
    paidAt: tx.paid_at ? Date.parse(tx.paid_at) || Date.now() : Date.now(),
    status: 'processing',
    downloadUrl: product.delivery === 'download' ? product.deliveryUrl : undefined,
    creditAmount: product.creditAmount,
    creditKind: product.creditKind,
  };
  const created = await createOrder(order);
  const current = created ? order : (await getOrder(reference)) ?? order;
  return { ok: true, order: await fulfilOrder(current) };
}
