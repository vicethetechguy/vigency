import { redisCommand, redisPipeline } from './redis';

/**
 * Course purchases. A course is a bootcamp (see lib/bootcamps.ts).
 *
 * Storage (Upstash Redis):
 *   enroll:<userId>          hash  bootcampId -> Enrollment JSON
 *   enrollment:<reference>   string Enrollment JSON (idempotency: one enrolment per Paystack reference)
 *   enrollments:all          zset  reference scored by time (admin list)
 */

export type Enrollment = {
  reference: string;
  userId: string;
  name: string;
  email: string;
  bootcampId: string;
  courseTitle: string;
  amountNGN: number;
  paidAt: number;
  /** Set when the enrolment came from a coupon code instead of Paystack. */
  coupon?: string;
};

export async function recordEnrollment(e: Enrollment): Promise<boolean> {
  // NX makes this safe to call from both the redirect check and the webhook.
  const claimed = await redisCommand(['SET', `enrollment:${e.reference}`, JSON.stringify(e), 'NX']);
  if (claimed !== 'OK') return false;
  await redisPipeline([
    ['HSET', `enroll:${e.userId}`, e.bootcampId, JSON.stringify(e)],
    ['ZADD', 'enrollments:all', String(e.paidAt), e.reference],
  ]);
  return true;
}

export async function getUserEnrollments(userId: string): Promise<Enrollment[]> {
  const flat = ((await redisCommand(['HGETALL', `enroll:${userId}`])) || []) as string[];
  const items: Enrollment[] = [];
  for (let i = 1; i < flat.length; i += 2) {
    try {
      items.push(JSON.parse(flat[i]));
    } catch {
      /* skip */
    }
  }
  return items.sort((a, b) => b.paidAt - a.paidAt);
}

export async function isEnrolled(userId: string, bootcampId: string): Promise<boolean> {
  return Number(await redisCommand(['HEXISTS', `enroll:${userId}`, bootcampId])) === 1;
}

export async function listEnrollments(limit = 200): Promise<Enrollment[]> {
  const refs = ((await redisCommand(['ZREVRANGE', 'enrollments:all', 0, limit - 1])) || []) as string[];
  if (!refs.length) return [];
  const rows = (await redisPipeline(refs.map((r) => ['GET', `enrollment:${r}`]))) as (string | null)[];
  return rows.flatMap((json) => {
    try {
      return json ? [JSON.parse(json) as Enrollment] : [];
    } catch {
      return [];
    }
  });
}
