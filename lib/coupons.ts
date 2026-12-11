import crypto from 'crypto';
import { redisCommand, redisPipeline } from './redis';
import { getBootcamp } from './bootcamps';
import { isEnrolled, recordEnrollment } from './enrollments';
import { createOrder, getOrder, type Order } from './orders';
import { fulfilOrder } from './product-payments';
import { getProduct } from './products';

/**
 * Coupon codes the admin sells by hand (bank transfer, cash) instead of Paystack.
 * Each code unlocks one shop product or one course. Redeeming it creates the
 * same order or enrolment a Paystack payment would, at ₦0 and tagged with the code.
 *
 * Storage (Upstash Redis):
 *   coupon:<CODE>                string Coupon JSON
 *   coupons:all                  zset   code scored by creation time
 *   coupon:uses:<CODE>           int    redemptions so far (INCR keeps it race-safe)
 *   coupon:by:<CODE>:<userId>    string set once per account, so nobody redeems a code twice
 */

export type CouponKind = 'product' | 'course';

export type CouponRedemption = { userId: string; name: string; email: string; at: number; reference: string };

export type Coupon = {
  code: string;
  kind: CouponKind;
  targetId: string;
  targetTitle: string;
  /** Codes made together share a batch. */
  batchId: string;
  /** Admin's note, e.g. who paid and how. */
  note: string;
  maxUses: number;
  status: 'active' | 'disabled';
  createdAt: number;
  redemptions: CouponRedemption[];
};

/** Codes per server request; the admin page sends requests back to back for more. */
export const MAX_CODES_PER_BATCH = 200;
/** Most codes the admin can ask for in one go. */
export const MAX_CODES_PER_RUN = 1000;
export const MAX_USES_PER_CODE = 1000;

const key = (code: string) => `coupon:${code}`;
const usesKey = (code: string) => `coupon:uses:${code}`;
const byKey = (code: string, userId: string) => `coupon:by:${code}:${userId}`;

// No 0/O or 1/I/L, so codes survive being read out over the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newCode(): string {
  const bytes = crypto.randomBytes(8);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `VG-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Accepts what people type: lowercase, spaces, missing dashes. */
export function normalizeCode(input: string): string {
  const raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const body = raw.startsWith('VG') ? raw.slice(2) : raw;
  return body.length === 8 ? `VG-${body.slice(0, 4)}-${body.slice(4)}` : '';
}

export async function getCoupon(code: string): Promise<Coupon | null> {
  const json = (await redisCommand(['GET', key(code)])) as string | null;
  return json ? (JSON.parse(json) as Coupon) : null;
}

async function saveCoupon(c: Coupon) {
  await redisCommand(['SET', key(c.code), JSON.stringify(c)]);
}

export async function listCoupons(limit = 1000): Promise<Coupon[]> {
  const codes = ((await redisCommand(['ZREVRANGE', 'coupons:all', 0, limit - 1])) || []) as string[];
  if (!codes.length) return [];
  const rows = (await redisPipeline(codes.map((c) => ['GET', key(c)]))) as (string | null)[];
  return rows.filter(Boolean).map((r) => JSON.parse(r as string) as Coupon);
}

/** Looks up what a code would unlock; null if it no longer exists. */
async function findTarget(kind: CouponKind, id: string): Promise<{ title: string; price: number } | null> {
  if (kind === 'product') {
    const p = await getProduct(id);
    return p ? { title: p.title, price: p.price } : null;
  }
  const b = await getBootcamp(id);
  return b ? { title: b.title, price: b.price } : null;
}

export async function createCoupons(opts: { kind: CouponKind; targetId: string; count: number; maxUses: number; note: string; batchId?: string }): Promise<Coupon[]> {
  const target = await findTarget(opts.kind, opts.targetId);
  if (!target) throw new Error('TARGET_NOT_FOUND');
  // Requests that belong to one run share a batch.
  const batchId = opts.batchId && /^[a-z0-9-]{4,40}$/i.test(opts.batchId) ? opts.batchId : crypto.randomUUID().slice(0, 8);
  const now = Date.now();
  const made: Coupon[] = [];
  for (let i = 0; i < opts.count; i++) {
    // Retry on the (very unlikely) chance a code already exists.
    for (let attempt = 0; attempt < 5; attempt++) {
      const c: Coupon = {
        code: newCode(),
        kind: opts.kind,
        targetId: opts.targetId,
        targetTitle: target.title,
        batchId,
        note: opts.note,
        maxUses: opts.maxUses,
        status: 'active',
        createdAt: now + i,
        redemptions: [],
      };
      const ok = await redisCommand(['SET', key(c.code), JSON.stringify(c), 'NX']);
      if (ok === 'OK') {
        await redisCommand(['ZADD', 'coupons:all', String(c.createdAt), c.code]);
        made.push(c);
        break;
      }
    }
  }
  return made;
}

export async function setCouponStatus(code: string, status: Coupon['status']): Promise<Coupon | null> {
  const c = await getCoupon(code);
  if (!c) return null;
  c.status = status;
  await saveCoupon(c);
  return c;
}

/** Only unused codes can be deleted; used ones are kept as a record (disable them instead). */
export async function deleteCoupon(code: string): Promise<'deleted' | 'used' | 'missing'> {
  const c = await getCoupon(code);
  if (!c) return 'missing';
  if (c.redemptions.length) return 'used';
  await redisPipeline([
    ['DEL', key(code)],
    ['DEL', usesKey(code)],
    ['ZREM', 'coupons:all', code],
  ]);
  return 'deleted';
}

export type RedeemResult =
  | { ok: true; kind: CouponKind; title: string; order?: Order }
  | { ok: false; reason: string };

/** Redeems a code for a signed-in account and grants the product or course. */
export async function redeemCoupon(input: string, user: { id: string; name: string; email: string }): Promise<RedeemResult> {
  const code = normalizeCode(input);
  if (!code) return { ok: false, reason: 'That doesn’t look like a Vigency code. It should look like VG-ABCD-EFGH.' };
  const c = await getCoupon(code);
  if (!c) return { ok: false, reason: 'We couldn’t find that code. Check it and try again.' };
  if (c.status !== 'active') return { ok: false, reason: 'This code has been switched off. Contact the person who sold it to you.' };

  if (c.kind === 'course') {
    const b = await getBootcamp(c.targetId);
    if (!b) return { ok: false, reason: 'The course for this code no longer exists. Contact Vigency.' };
    if (await isEnrolled(user.id, b.id)) return { ok: false, reason: `You already have ${b.title}. Keep the code for someone else.` };
  } else if (!(await getProduct(c.targetId))) {
    return { ok: false, reason: 'The product for this code no longer exists. Contact Vigency.' };
  }

  // One redemption per account…
  const mine = await redisCommand(['SET', byKey(code, user.id), '1', 'NX']);
  if (mine !== 'OK') return { ok: false, reason: 'You’ve already used this code.' };
  // …and no more than the code allows, even if several people try at once.
  const n = Number(await redisCommand(['INCR', usesKey(code)]));
  if (n > c.maxUses) {
    await redisCommand(['DEL', byKey(code, user.id)]);
    return { ok: false, reason: 'This code has already been used.' };
  }

  const reference = `CPN-${code.replace(/-/g, '')}-${n}`;
  let result: RedeemResult;
  if (c.kind === 'course') {
    const b = (await getBootcamp(c.targetId))!;
    await recordEnrollment({
      reference,
      userId: user.id,
      name: user.name,
      email: user.email,
      bootcampId: b.id,
      courseTitle: b.title,
      amountNGN: 0,
      paidAt: Date.now(),
      coupon: code,
    });
    result = { ok: true, kind: 'course', title: b.title };
  } else {
    const p = (await getProduct(c.targetId))!;
    const order: Order = {
      reference,
      userId: user.id,
      name: user.name,
      email: user.email,
      productId: p.id,
      productTitle: p.title,
      category: p.category,
      delivery: p.delivery,
      amountNGN: 0,
      paidAt: Date.now(),
      status: 'processing',
      downloadUrl: p.delivery === 'download' ? p.deliveryUrl : undefined,
      creditAmount: p.creditAmount,
      creditKind: p.creditKind,
      coupon: code,
    };
    await createOrder(order);
    const delivered = await fulfilOrder((await getOrder(reference)) ?? order);
    result = { ok: true, kind: 'product', title: p.title, order: delivered };
  }

  // Keep a record on the code for the admin.
  const latest = (await getCoupon(code)) ?? c;
  latest.redemptions = [...latest.redemptions, { userId: user.id, name: user.name, email: user.email, at: Date.now(), reference }];
  await saveCoupon(latest);
  return result;
}
