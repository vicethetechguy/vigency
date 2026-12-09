import crypto from 'node:crypto';
import { redisCommand, redisPipeline } from './redis';
import { stockCounts } from './spyda-stock';

/**
 * Shop products, managed from /admin → Shop. Courses ("AI Skills") are not
 * stored here: the shop lists them straight from lib/bootcamps.ts.
 *
 * Storage (Upstash Redis):
 *   products              hash   id -> Product JSON (no image bytes)
 *   product:image:<id>    string picture as a data URL
 */

import type { Product, PublicProduct } from './product-types';
export * from './product-types';
import { MAX_SPYDA_CREDITS, MAX_SPYDA_USES, PRODUCT_CATEGORIES, SPYDA_CREDIT_KINDS, type Delivery, type ProductCategory, type SpydaCreditKind } from './product-types';

export const toPublicProduct = ({ deliveryUrl: _d, ...p }: Product): PublicProduct => p;

export type ProductInput = Omit<Product, 'id' | 'hasImage' | 'createdAt' | 'updatedAt'> & { image?: string | null };

const HASH = 'products';
const imageKey = (id: string) => `product:image:${id}`;
export const MAX_PRODUCT_IMAGE_LENGTH = 900_000;

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const toNumber = (v: unknown) => {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};

export function parseProductInput(body: any): { error: string } | { input: ProductInput } {
  const category = (PRODUCT_CATEGORIES as readonly string[]).includes(body?.category) ? (body.category as ProductCategory) : null;
  if (!category) return { error: 'Choose a category.' };
  const title = clean(body?.title, 90);
  if (!title) return { error: 'Give the product a name.' };
  const price = toNumber(body?.price);
  if (price === undefined || price < 100) return { error: 'Enter a price of at least ₦100.' };
  const originalPrice = toNumber(body?.originalPrice);

  const delivery: Delivery = category === 'spyda' ? 'spyda_code' : body?.delivery === 'download' ? 'download' : 'manual';
  const deliveryUrl = clean(body?.deliveryUrl, 600);
  if (delivery === 'download') {
    try {
      if (new URL(deliveryUrl).protocol !== 'https:') throw new Error();
    } catch {
      return { error: 'Add the private download link (a full https:// link) buyers get after paying.' };
    }
  }
  const creditAmount = Math.round(Number(body?.creditAmount));
  if (delivery === 'spyda_code' && !(creditAmount >= 1 && creditAmount <= MAX_SPYDA_CREDITS)) {
    return { error: 'Enter how many Spyda credits each code gives (1 to 1,000,000).' };
  }

  const creditKind: SpydaCreditKind = (SPYDA_CREDIT_KINDS as readonly string[]).includes(body?.creditKind) ? body.creditKind : 'ai';
  const uses = Array.isArray(body?.uses)
    ? [...new Set((body.uses as unknown[]).map((u) => clean(u, 60)).filter(Boolean))].slice(0, MAX_SPYDA_USES)
    : [];

  let image: string | null | undefined = undefined;
  if (body?.image === null) image = null;
  else if (typeof body?.image === 'string' && body.image) {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image)) return { error: 'Pictures must be JPG, PNG or WebP.' };
    if (body.image.length > MAX_PRODUCT_IMAGE_LENGTH) return { error: 'That picture is too large. Use one under 650 KB.' };
    image = body.image;
  }

  return {
    input: {
      category,
      title,
      summary: clean(body?.summary, 160),
      description: clean(body?.description, 1500),
      price,
      originalPrice: originalPrice && originalPrice > price ? originalPrice : undefined,
      delivery,
      deliveryUrl: delivery === 'download' ? deliveryUrl : undefined,
      creditAmount: delivery === 'spyda_code' ? creditAmount : undefined,
      creditKind: delivery === 'spyda_code' ? creditKind : undefined,
      uses: delivery === 'spyda_code' && uses.length ? uses : undefined,
      deliveryNote: clean(body?.deliveryNote, 160) || undefined,
      featured: Boolean(body?.featured),
      published: body?.published !== false,
      soldOut: Boolean(body?.soldOut),
      image,
    },
  };
}

const parse = (json: string): Product | null => {
  try {
    return JSON.parse(json) as Product;
  } catch {
    return null;
  }
};

export async function listProducts(): Promise<Product[]> {
  const flat = ((await redisCommand(['HGETALL', HASH])) || []) as string[];
  const items: Product[] = [];
  for (let i = 1; i < flat.length; i += 2) {
    const p = parse(flat[i]);
    if (p) items.push(p);
  }
  return items.sort((a, b) => Number(b.featured) - Number(a.featured) || a.price - b.price);
}

export async function getPublicProducts(): Promise<PublicProduct[]> {
  const products = (await listProducts()).filter((p) => p.published);
  const spydaIds = products.filter((p) => p.category === 'spyda').map((p) => p.id);
  const counts = await stockCounts(spydaIds).catch(() => ({} as Record<string, number>));
  return products.map((p) => {
    const pub = toPublicProduct(p);
    if (p.category !== 'spyda') return pub;
    const left = counts[p.id] ?? 0;
    return { ...pub, stockCount: left, soldOut: p.soldOut || left === 0 };
  });
}

export async function getProduct(id: string): Promise<Product | null> {
  const json = (await redisCommand(['HGET', HASH, id])) as string | null;
  return json ? parse(json) : null;
}

export async function getProductImage(id: string): Promise<string | null> {
  return (await redisCommand(['GET', imageKey(id)])) as string | null;
}

export async function saveProduct(input: ProductInput, id?: string): Promise<Product> {
  const existing = id ? await getProduct(id) : null;
  if (id && !existing) throw new Error('NOT_FOUND');
  const { image, ...fields } = input;
  const now = Date.now();
  const productId = existing?.id ?? crypto.randomUUID().slice(0, 12);
  const record: Product = {
    ...fields,
    id: productId,
    hasImage: image === undefined ? existing?.hasImage ?? false : image !== null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const commands: unknown[][] = [['HSET', HASH, productId, JSON.stringify(record)]];
  if (typeof image === 'string') commands.push(['SET', imageKey(productId), image]);
  if (image === null) commands.push(['DEL', imageKey(productId)]);
  await redisPipeline(commands);
  return record;
}

export async function deleteProduct(id: string): Promise<void> {
  await redisPipeline([
    ['HDEL', HASH, id],
    ['DEL', imageKey(id)],
  ]);
}
