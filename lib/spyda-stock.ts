import { redisCommand, redisPipeline } from './redis';
import { generateSpydaCoupon, SpydaError } from './spyda';

/**
 * Stock of pre-generated Spyda codes for each Spyda Card product.
 * Admins press "Generate codes"; Spyda creates real codes; each sale takes one.
 *
 * Storage (Upstash Redis):
 *   spyda:stock:<productId>   list  codes waiting to be sold (oldest first)
 *   spyda:sold:<productId>    list  codes already handed to buyers (audit)
 */

const stockKey = (id: string) => `spyda:stock:${id}`;
const soldKey = (id: string) => `spyda:sold:${id}`;
/** Codes per server request (kept small so one request never times out). */
export const MAX_CODES_PER_BATCH = 25;
/** The admin page sends requests back to back up to this many in one go. */
export const MAX_CODES_PER_RUN = 1000;
/** Codes requested from Spyda at the same time. */
const PARALLEL = 5;

/** Generates `count` codes with Spyda and adds them to the card's stock. Returns the new codes. */
export async function generateStock(productId: string, credits: number, count: number, creditKind?: string): Promise<{ codes: string[]; failed: number; reason?: string }> {
  const n = Math.max(1, Math.min(MAX_CODES_PER_BATCH, Math.round(count)));
  const codes: string[] = [];
  let reason: string | undefined;
  const one = async () => {
    try {
      const coupon = await generateSpydaCoupon(credits, creditKind);
      if (coupon?.code) codes.push(coupon.code);
      return true;
    } catch (error) {
      console.error('Spyda code generation failed', error);
      reason ??= error instanceof SpydaError ? error.message : 'Spyda could not create the code.';
      return false;
    }
  };
  // The first on its own: if it fails, Spyda usually isn't set up, so stop early.
  if (await one()) {
    for (let done = 1; done < n; done += PARALLEL) {
      await Promise.all(Array.from({ length: Math.min(PARALLEL, n - done) }, one));
    }
  }
  if (codes.length) await redisCommand(['RPUSH', stockKey(productId), ...codes]);
  return { codes, failed: n - codes.length, reason };
}

/** Takes one code from stock for a buyer, or null if the stock is empty. */
export async function takeCode(productId: string): Promise<string | null> {
  const code = (await redisCommand(['LPOP', stockKey(productId)])) as string | null;
  if (code) await redisCommand(['RPUSH', soldKey(productId), code]);
  return code;
}

export async function stockCount(productId: string): Promise<number> {
  return Number(await redisCommand(['LLEN', stockKey(productId)]));
}

export async function stockCounts(productIds: string[]): Promise<Record<string, number>> {
  if (!productIds.length) return {};
  const counts = await redisPipeline(productIds.map((id) => ['LLEN', stockKey(id)]));
  return Object.fromEntries(productIds.map((id, i) => [id, Number(counts[i] || 0)]));
}

/** Admin view of a card's stock and what has been sold. */
export async function listStock(productId: string): Promise<{ available: string[]; sold: string[] }> {
  const [available, sold] = await redisPipeline([
    ['LRANGE', stockKey(productId), 0, -1],
    ['LRANGE', soldKey(productId), 0, -1],
  ]);
  return { available: (available as string[]) || [], sold: (sold as string[]) || [] };
}

export async function deleteStock(productId: string): Promise<void> {
  await redisPipeline([
    ['DEL', stockKey(productId)],
    ['DEL', soldKey(productId)],
  ]);
}
