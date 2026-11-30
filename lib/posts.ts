import crypto from 'node:crypto';
import { redisCommand, redisPipeline } from './redis';

/**
 * Blog posts, managed from /admin → Blog.
 *
 * Storage (Upstash Redis):
 *   posts              hash   id -> Post JSON (no image bytes)
 *   post:image:<id>    string cover image as a data URL
 */

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Plain text. Blank lines start new paragraphs; lines starting with "## " become headings. */
  body: string;
  author: string;
  hasImage: boolean;
  published: boolean;
  createdAt: number;
  updatedAt: number;
};

export type PostInput = Omit<Post, 'id' | 'slug' | 'hasImage' | 'createdAt' | 'updatedAt'> & { image?: string | null };

export const MAX_POST_IMAGE_LENGTH = 900_000;

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/[\s_-]+/g, '-')
      .slice(0, 70) || 'post'
  );
}

export function parsePostInput(body: any): { error: string } | { input: PostInput } {
  const title = clean(body?.title, 120);
  const excerpt = clean(body?.excerpt, 280);
  const text = clean(body?.body, 20_000);
  const author = clean(body?.author, 60) || 'Vigency';
  if (!title) return { error: 'Give the post a title.' };
  if (text.length < 20) return { error: 'Write the post before publishing it.' };

  let image: string | null | undefined = undefined;
  if (body?.image === null) image = null;
  else if (typeof body?.image === 'string' && body.image) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image)) return { error: 'Cover must be a JPG, PNG or WebP picture.' };
    if (body.image.length > MAX_POST_IMAGE_LENGTH) return { error: 'That cover is too large. Use one under 650 KB.' };
    image = body.image;
  }
  return { input: { title, excerpt, body: text, author, published: body?.published !== false, image } };
}

const parse = (json: string): Post | null => {
  try {
    return JSON.parse(json) as Post;
  } catch {
    return null;
  }
};

export async function listPosts(): Promise<Post[]> {
  const flat = ((await redisCommand(['HGETALL', 'posts'])) || []) as string[];
  const items: Post[] = [];
  for (let i = 1; i < flat.length; i += 2) {
    const p = parse(flat[i]);
    if (p) items.push(p);
  }
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getPublishedPosts(): Promise<Post[]> {
  return (await listPosts()).filter((p) => p.published);
}

export async function getPost(id: string): Promise<Post | null> {
  const json = (await redisCommand(['HGET', 'posts', id])) as string | null;
  return json ? parse(json) : null;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  return (await listPosts()).find((p) => p.slug === slug && p.published) ?? null;
}

export async function getPostImage(id: string): Promise<string | null> {
  return (await redisCommand(['GET', `post:image:${id}`])) as string | null;
}

export async function savePost(input: PostInput, id?: string): Promise<Post> {
  const existing = id ? await getPost(id) : null;
  if (id && !existing) throw new Error('NOT_FOUND');
  const { image, ...fields } = input;
  const now = Date.now();
  const postId = existing?.id ?? crypto.randomUUID().slice(0, 12);

  let slug = existing?.slug;
  if (!slug) {
    const taken = new Set((await listPosts()).map((p) => p.slug));
    const base = slugify(fields.title);
    slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  }

  const record: Post = {
    ...fields,
    id: postId,
    slug,
    hasImage: image === undefined ? existing?.hasImage ?? false : image !== null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const commands: unknown[][] = [['HSET', 'posts', postId, JSON.stringify(record)]];
  if (typeof image === 'string') commands.push(['SET', `post:image:${postId}`, image]);
  if (image === null) commands.push(['DEL', `post:image:${postId}`]);
  await redisPipeline(commands);
  return record;
}

export async function deletePost(id: string): Promise<void> {
  await redisPipeline([
    ['HDEL', 'posts', id],
    ['DEL', `post:image:${id}`],
  ]);
}
