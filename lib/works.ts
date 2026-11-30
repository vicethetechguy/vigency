import crypto from 'node:crypto';
import { redisCommand, redisPipeline } from './redis';
import { getSkill, isSkillSlug, type SkillSlug } from './skills';

/**
 * Portfolio works shown on each skill page (/skills/<slug>) and managed from /admin → Works.
 *
 * Storage (Upstash Redis):
 *   works                hash    id -> Work JSON (no image bytes)
 *   work:image:<id>      string  picture as a data URL (resized in the browser before upload)
 *
 * Pictures (flyers, covers, screenshots, video thumbnails) are stored directly.
 * Videos and ebook files are too large for Redis, so they are added as links
 * (YouTube, Vimeo, Google Drive, a direct .mp4, a PDF or a store page).
 */

export const WORK_KINDS = ['image', 'video', 'ebook', 'link'] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export type Work = {
  id: string;
  skill: SkillSlug;
  category: string;
  title: string;
  description: string;
  kind: WorkKind;
  /** Video, ebook file, live site or walkthrough link. */
  mediaUrl?: string;
  /** Who made it, e.g. a learner's name. Optional. */
  credit?: string;
  /** "How it was done": one step per line. */
  process?: string;
  /** AI tools used, comma separated. */
  tools?: string;
  /** The course (bootcamp id) that teaches this. Falls back to an open course of the same skill. */
  courseId?: string;
  hasImage: boolean;
  featured: boolean;
  published: boolean;
  createdAt: number;
  updatedAt: number;
};

export type WorkInput = Omit<Work, 'id' | 'hasImage' | 'createdAt' | 'updatedAt'> & {
  /** data:image/... to set, null to remove, undefined to keep the current image */
  image?: string | null;
};

const HASH = 'works';
const imageKey = (id: string) => `work:image:${id}`;
export const MAX_WORK_IMAGE_LENGTH = 900_000; // ~650 KB of image bytes

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Checks and normalises what the admin form sends. Returns an error message or the clean input. */
export function parseWorkInput(body: any, hadImage = false): { error: string } | { input: WorkInput } {
  if (!isSkillSlug(body?.skill)) return { error: 'Choose which skill this work belongs to.' };
  const skill = body.skill as SkillSlug;
  const categories = getSkill(skill)!.items;
  const category = categories.includes(body?.category) ? (body.category as string) : categories[0];
  const title = clean(body?.title, 90);
  const description = clean(body?.description, 400);
  const credit = clean(body?.credit, 60);
  const kind = (WORK_KINDS as readonly string[]).includes(body?.kind) ? (body.kind as WorkKind) : 'image';
  const mediaUrl = clean(body?.mediaUrl, 600);
  const processText = clean(body?.process, 2000);
  const tools = clean(body?.tools, 200);
  const courseId = clean(body?.courseId, 40);

  if (!title) return { error: 'Give the work a title.' };
  if (mediaUrl) {
    try {
      const url = new URL(mediaUrl);
      if (url.protocol !== 'https:') throw new Error();
    } catch {
      return { error: 'The link must be a full https:// link.' };
    }
  }

  let image: string | null | undefined = undefined;
  if (body?.image === null) image = null;
  else if (typeof body?.image === 'string' && body.image) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image)) {
      return { error: 'Pictures must be JPG, PNG or WebP.' };
    }
    if (body.image.length > MAX_WORK_IMAGE_LENGTH) return { error: 'That picture is too large. Use one under 650 KB.' };
    image = body.image;
  }

  const willHaveImage = image === undefined ? hadImage : image !== null;
  if (kind === 'video' && !mediaUrl) return { error: 'Add the video link (YouTube, Vimeo, Google Drive or .mp4).' };
  if ((kind === 'image' || kind === 'ebook') && !willHaveImage) {
    return { error: kind === 'ebook' ? 'Upload the ebook cover.' : 'Upload the picture for this work.' };
  }
  if (kind === 'link' && !mediaUrl) return { error: 'Add the link people should open.' };

  return {
    input: {
      skill,
      category,
      title,
      description,
      kind,
      mediaUrl: mediaUrl || undefined,
      credit: credit || undefined,
      process: processText || undefined,
      tools: tools || undefined,
      courseId: courseId || undefined,
      featured: Boolean(body?.featured),
      published: body?.published !== false,
      image,
    },
  };
}

function parseStored(json: string): Work | null {
  try {
    return JSON.parse(json) as Work;
  } catch {
    return null;
  }
}

/** Featured first, then newest. */
function order(a: Work, b: Work) {
  return Number(b.featured) - Number(a.featured) || b.createdAt - a.createdAt;
}

export async function listWorks(): Promise<Work[]> {
  const flat = ((await redisCommand(['HGETALL', HASH])) || []) as string[];
  const items: Work[] = [];
  for (let i = 1; i < flat.length; i += 2) {
    const w = parseStored(flat[i]);
    if (w) items.push(w);
  }
  return items.sort(order);
}

export async function getPublishedWorks(skill: SkillSlug): Promise<Work[]> {
  return (await listWorks()).filter((w) => w.skill === skill && w.published);
}

/** Published work counts per skill, for the landing page cards. */
export async function getWorkCounts(): Promise<Partial<Record<SkillSlug, number>>> {
  const counts: Partial<Record<SkillSlug, number>> = {};
  for (const w of await listWorks()) if (w.published) counts[w.skill] = (counts[w.skill] ?? 0) + 1;
  return counts;
}

export async function getPublishedWork(id: string): Promise<Work | null> {
  const w = await getWork(id);
  return w && w.published ? w : null;
}

export async function getWork(id: string): Promise<Work | null> {
  const json = (await redisCommand(['HGET', HASH, id])) as string | null;
  return json ? parseStored(json) : null;
}

export async function getWorkImage(id: string): Promise<string | null> {
  return (await redisCommand(['GET', imageKey(id)])) as string | null;
}

export async function saveWork(input: WorkInput, id?: string): Promise<Work> {
  const existing = id ? await getWork(id) : null;
  if (id && !existing) throw new Error('NOT_FOUND');

  const now = Date.now();
  const { image, ...fields } = input;
  const workId = existing?.id ?? crypto.randomUUID().slice(0, 12);
  const hasImage = image === undefined ? existing?.hasImage ?? false : image !== null;

  const record: Work = {
    ...fields,
    id: workId,
    hasImage,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const commands: unknown[][] = [['HSET', HASH, workId, JSON.stringify(record)]];
  if (typeof image === 'string') commands.push(['SET', imageKey(workId), image]);
  if (image === null) commands.push(['DEL', imageKey(workId)]);
  await redisPipeline(commands);
  return record;
}

export async function deleteWork(id: string): Promise<Work | null> {
  const existing = await getWork(id);
  await redisPipeline([
    ['HDEL', HASH, id],
    ['DEL', imageKey(id)],
  ]);
  return existing;
}
