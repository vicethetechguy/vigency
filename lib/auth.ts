import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redisCommand, redisPipeline } from './redis';

/**
 * Learner accounts (email + password) for comments, likes and course purchases.
 *
 * Storage (Upstash Redis):
 *   user:<id>              string  User JSON including the password hash
 *   user:email:<email>     string  user id
 *   session:<sha256>       string  user id, expires after 30 days
 *   ratelimit:<key>        counter used to slow down password guessing
 *
 * The session cookie holds a random token; only its SHA-256 is stored, so a
 * leaked database can't be used to sign in.
 */

export type User = { id: string; name: string; email: string; createdAt: number };
type StoredUser = User & { passHash: string };

export const SESSION_COOKIE = 'vg_session';
const SESSION_DAYS = 30;

const userKey = (id: string) => `user:${id}`;
const emailKey = (email: string) => `user:email:${email}`;
const sessionKey = (token: string) => `session:${crypto.createHash('sha256').update(token).digest('hex')}`;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function checkPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(salt, 'base64'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const publicUser = ({ passHash: _ignored, ...u }: StoredUser): User => u;

export function normaliseEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validateSignup(body: any): { error: string } | { name: string; email: string; password: string } {
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const email = normaliseEmail(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (name.length < 2) return { error: 'Enter your name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: 'Enter a valid email address.' };
  if (password.length < 8) return { error: 'Use a password of at least 8 characters.' };
  if (password.length > 200) return { error: 'That password is too long.' };
  return { name, email, password };
}

export async function createUser(name: string, email: string, password: string): Promise<User | null> {
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  // NX: fails if the email is already registered.
  const claimed = await redisCommand(['SET', emailKey(email), id, 'NX']);
  if (claimed !== 'OK') return null;
  const user: StoredUser = { id, name, email, createdAt: Date.now(), passHash: hashPassword(password) };
  await redisCommand(['SET', userKey(id), JSON.stringify(user)]);
  return publicUser(user);
}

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

export async function authenticate(email: string, password: string): Promise<User | null> {
  const id = (await redisCommand(['GET', emailKey(email)])) as string | null;
  // Still run a hash when the email is unknown so response times don't reveal which emails exist.
  if (!id) {
    checkPassword(password, hashPassword('not-a-real-password'));
    return null;
  }
  const user = await getStoredUser(id);
  if (!user || !checkPassword(password, user.passHash)) return null;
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
