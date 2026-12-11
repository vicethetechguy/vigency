import { redisCommand, redisPipeline } from './redis';
import type { Delivery, ProductCategory } from './product-types';

/**
 * Shop orders (course purchases live in lib/enrollments.ts).
 *
 * Storage (Upstash Redis):
 *   order:<reference>        string Order JSON (one order per Paystack reference)
 *   orders:user:<userId>     zset   reference scored by time
 *   orders:all               zset   reference scored by time (admin list)
 */

export type OrderStatus = 'processing' | 'delivered';

export type Order = {
  reference: string;
  userId: string;
  name: string;
  email: string;
  productId: string;
  productTitle: string;
  category: ProductCategory;
  delivery: Delivery;
  amountNGN: number;
  paidAt: number;
  status: OrderStatus;
  /** Spyda credit code, once generated. */
  code?: string;
  /** Credits on a Spyda card. */
  creditAmount?: number;
  creditKind?: 'ai' | 'download';
  /** Private download link, copied from the product when paid. */
  downloadUrl?: string;
  /** Message from the admin to the buyer, e.g. access details. */
  note?: string;
  deliveredAt?: number;
  /** Set when the order came from a coupon code instead of Paystack. */
  coupon?: string;
};

const key = (ref: string) => `order:${ref}`;

/** Creates the order once; returns false if it already exists (redirect + webhook both call this). */
export async function createOrder(order: Order): Promise<boolean> {
  const claimed = await redisCommand(['SET', key(order.reference), JSON.stringify(order), 'NX']);
  if (claimed !== 'OK') return false;
  await redisPipeline([
    ['ZADD', `orders:user:${order.userId}`, String(order.paidAt), order.reference],
    ['ZADD', 'orders:all', String(order.paidAt), order.reference],
  ]);
  return true;
}

export async function getOrder(reference: string): Promise<Order | null> {
  const json = (await redisCommand(['GET', key(reference)])) as string | null;
  if (!json) return null;
  try {
    return JSON.parse(json) as Order;
  } catch {
    return null;
  }
}

export async function saveOrder(order: Order): Promise<void> {
  await redisCommand(['SET', key(order.reference), JSON.stringify(order)]);
}

async function load(refs: string[]): Promise<Order[]> {
  if (!refs.length) return [];
  const rows = (await redisPipeline(refs.map((r) => ['GET', key(r)]))) as (string | null)[];
  return rows.flatMap((json) => {
    try {
      return json ? [JSON.parse(json) as Order] : [];
    } catch {
      return [];
    }
  });
}

export async function getUserOrders(userId: string): Promise<Order[]> {
  return load(((await redisCommand(['ZREVRANGE', `orders:user:${userId}`, 0, 99])) || []) as string[]);
}

export async function listOrders(limit = 300): Promise<Order[]> {
  return load(((await redisCommand(['ZREVRANGE', 'orders:all', 0, limit - 1])) || []) as string[]);
}
