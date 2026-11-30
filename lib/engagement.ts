import crypto from 'node:crypto';
import { redisCommand, redisPipeline } from './redis';

/**
 * Reviews (rating + comment), views and likes on works.
 *
 * Storage (Upstash Redis):
 *   reviews                     hash  reviewId -> Review JSON
 *   work:reviews:<workId>       zset  reviewId scored by time
 *   work:review:<workId>:<uid>  string reviewId (one review per person per work; posting again updates it)
 *   reviews:all                 zset  reviewId scored by time (testimonials and moderation)
 *   work:views:<workId>         counter
 *   work:likes:<workId>         set   user ids
 */

export type Review = {
  id: string;
  workId: string;
  userId: string;
  name: string;
  rating: number; // 1-5
  text: string;
  createdAt: number;
  updatedAt: number;
};

export type ReviewSummary = { average: number; count: number; breakdown: number[] };

const parse = (json: string | null): Review | null => {
  if (!json) return null;
  try {
    return JSON.parse(json) as Review;
  } catch {
    return null;
  }
};

export function parseReviewInput(body: any): { error: string } | { rating: number; text: string } {
  const rating = Math.round(Number(body?.rating));
  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 800) : '';
  if (!(rating >= 1 && rating <= 5)) return { error: 'Choose a rating from 1 to 5 stars.' };
  if (text.length < 3) return { error: 'Tell people what you think in a few words.' };
  return { rating, text };
}

export async function saveReview(workId: string, user: { id: string; name: string }, input: { rating: number; text: string }): Promise<Review> {
  const existingId = (await redisCommand(['GET', `work:review:${workId}:${user.id}`])) as string | null;
  const existing = existingId ? parse(await redisCommand(['HGET', 'reviews', existingId])) : null;
  const now = Date.now();
  const review: Review = {
    id: existing?.id ?? crypto.randomUUID().slice(0, 12),
    workId,
    userId: user.id,
    name: user.name,
    rating: input.rating,
    text: input.text,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await redisPipeline([
    ['HSET', 'reviews', review.id, JSON.stringify(review)],
    ['ZADD', `work:reviews:${workId}`, String(review.createdAt), review.id],
    ['ZADD', 'reviews:all', String(review.createdAt), review.id],
    ['SET', `work:review:${workId}:${user.id}`, review.id],
  ]);
  return review;
}

async function loadReviews(ids: string[]): Promise<Review[]> {
  if (!ids.length) return [];
  const rows = (await redisCommand(['HMGET', 'reviews', ...ids])) as (string | null)[];
  return rows.map(parse).filter((r): r is Review => Boolean(r));
}

export async function getWorkReviews(workId: string): Promise<Review[]> {
  const ids = ((await redisCommand(['ZREVRANGE', `work:reviews:${workId}`, 0, 199])) || []) as string[];
  return loadReviews(ids);
}

export async function getRecentReviews(limit = 60): Promise<Review[]> {
  const ids = ((await redisCommand(['ZREVRANGE', 'reviews:all', 0, limit - 1])) || []) as string[];
  return loadReviews(ids);
}

export function summarise(reviews: Pick<Review, "rating">[]): ReviewSummary {
  const breakdown = [0, 0, 0, 0, 0];
  for (const r of reviews) breakdown[r.rating - 1]++;
  const count = reviews.length;
  const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  return { average: Math.round(average * 10) / 10, count, breakdown };
}

export async function deleteReview(id: string): Promise<Review | null> {
  const review = parse(await redisCommand(['HGET', 'reviews', id]));
  if (!review) return null;
  await redisPipeline([
    ['HDEL', 'reviews', id],
    ['ZREM', `work:reviews:${review.workId}`, id],
    ['ZREM', 'reviews:all', id],
    ['DEL', `work:review:${review.workId}:${review.userId}`],
  ]);
  return review;
}

export async function addView(workId: string): Promise<number> {
  return Number(await redisCommand(['INCR', `work:views:${workId}`]));
}

export async function toggleLike(workId: string, userId: string): Promise<{ liked: boolean; likes: number }> {
  const key = `work:likes:${workId}`;
  const isMember = Number(await redisCommand(['SISMEMBER', key, userId])) === 1;
  const [, count] = await redisPipeline([[isMember ? 'SREM' : 'SADD', key, userId], ['SCARD', key]]);
  return { liked: !isMember, likes: Number(count) };
}

export async function getStats(workId: string, userId?: string): Promise<{ views: number; likes: number; liked: boolean }> {
  const commands: unknown[][] = [
    ['GET', `work:views:${workId}`],
    ['SCARD', `work:likes:${workId}`],
  ];
  if (userId) commands.push(['SISMEMBER', `work:likes:${workId}`, userId]);
  const [views, likes, liked] = await redisPipeline(commands);
  return { views: Number(views || 0), likes: Number(likes || 0), liked: Number(liked || 0) === 1 };
}
