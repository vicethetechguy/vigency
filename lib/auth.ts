import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redisCommand, redisPipeline } from './redis';

/**
 * Learner accounts for comments, likes and course purchases. People sign in
 * or sign up with Supabase Auth (email + password, or Google through Supabase);
 * the server checks the Supabase token and links it to an account here by
 * email, so an account made earlier with the same email keeps its reviews and courses.
 *
 * Storage (Upstash Redis):
 *   user:<id>              string  User JSON
 *   user:email:<email>     string  user id
 *   user:<provider>:<id>   string  user id for a linked sign-in (e.g. user:supabase:<uuid>)
 *   session:<sha256>       string  user id, expires after 30 days
 *   ratelimit:<key>        counter
 *
 * The session cookie holds a random token; only its SHA-256 is stored, so a
 * leaked database can't be used to sign in.
 */

export type User = { id: string; name: string; email: string; createdAt: number };
type StoredUser = User & { passHash?: string; googleSub?: string; links?: string[] };

export const SESSION_COOKIE = 'vg_session';
const SESSION_DAYS = 30;

const userKey = (id: string) => `user:${id}`;
const emailKey = (email: string) => `user:email:${email}`;
const linkKey = (provider: string, sub: string) => `user:${provider}:${sub}`;
const sessionKey = (token: string) => `session:${crypto.createHash('sha256').update(token).digest('hex')}`;

const publicUser = ({ passHash: _p, googleSub: _g, links: _l, ...u }: StoredUser): User => u;

async function getStoredUser(id: string): Promise<StoredUser | null> {
  const json = (await redisCommand(['GET', userKey(id)])) as string | null;
  if (!json) return null;
  try {
    return JSON.parse(json) as StoredUser;
  } catch {
    return null;
  }
}

export async function getUser(id: string): Promise<User | null> {
  const u = await getStoredUser(id);
  return u ? publicUser(u) : null;
}

/** Finds the account for a verified sign-in (linking by email), or creates one. */
export async function upsertAuthUser(profile: { provider: 'supabase'; sub: string; email: string; name: string }): Promise<User> {
  const key = linkKey(profile.provider, profile.sub);
  const tag = `${profile.provider}:${profile.sub}`;
  const bySub = (await redisCommand(['GET', key])) as string | null;
  const existingId = bySub || ((await redisCommand(['GET', emailKey(profile.email)])) as string | null);

  if (existingId) {
    const stored = await getStoredUser(existingId);
    if (stored) {
      if (!stored.links?.includes(tag)) {
        stored.links = [...(stored.links ?? []), tag];
        await redisPipeline([
          ['SET', userKey(stored.id), JSON.stringify(stored)],
          ['SET', key, stored.id],
        ]);
      }
      return publicUser(stored);
    }
  }

  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const claimed = await redisCommand(['SET', emailKey(profile.email), id, 'NX']);
  if (claimed !== 'OK') {
    // Another request created it a moment ago.
    const otherId = (await redisCommand(['GET', emailKey(profile.email)])) as string;
    const other = await getStoredUser(otherId);
    if (other) return publicUser(other);
  }
  const user: StoredUser = { id, name: profile.name, email: profile.email, createdAt: Date.now(), links: [tag] };
  await redisPipeline([
    ['SET', userKey(id), JSON.stringify(user)],
    ['SET', key, id],
  ]);
  return publicUser(user);
}

/** Starts a session and sets the cookie. Call from a Route Handler. */
export async function startSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('base64url');
  await redisCommand(['SET', sessionKey(token), userId, 'EX', SESSION_DAYS * 86400]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await redisCommand(['DEL', sessionKey(token)]).catch(() => null);
  jar.delete(SESSION_COOKIE);
}

/** The signed-in learner, or null. Works in Server Components and Route Handlers. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  try {
    const id = (await redisCommand(['GET', sessionKey(token)])) as string | null;
    return id ? await getUser(id) : null;
  } catch {
    return null;
  }
}

/** Returns false once `limit` attempts were made for `key` inside `windowSec`. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  try {
    const [count] = await redisPipeline([
      ['INCR', `ratelimit:${key}`],
      ['EXPIRE', `ratelimit:${key}`, windowSec, 'NX'],
    ]);
    return Number(count) <= limit;
  } catch {
    return true;
  }
}

export function clientIp(request: Request): string {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

/** Blocks cross-site form posts: state-changing requests must come from this site. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // same-origin fetches from older browsers omit it; cookies are SameSite=Lax anyway
  try {
    return new URL(origin).host === new URL(request.url).host || origin === process.env.NEXT_PUBLIC_SITE_URL;
  } catch {
    return false;
  }
}
