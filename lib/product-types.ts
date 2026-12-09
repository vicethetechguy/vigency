/** Shop product types and labels, safe to import in the browser. */

export const PRODUCT_CATEGORIES = ['spyda', 'prompts', 'tools'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<ProductCategory | 'skills', string> = {
  spyda: 'Spyda Codes',
  prompts: 'Prompt systems',
  skills: 'AI Skills',
  tools: 'Digital tools',
};

/**
 * How the buyer receives it:
 *   spyda_code  a Spyda credit code is generated automatically after payment
 *   download    the private link is shown on their dashboard after payment
 *   manual      the admin delivers it (e.g. account access) and marks the order delivered
 */
export type Delivery = 'spyda_code' | 'download' | 'manual';
/** Quick picks in the admin; any whole amount from 1 to 1,000,000 credits is allowed. */
export const SPYDA_CREDIT_SUGGESTIONS = [500, 1000, 2800, 5000] as const;
export const MAX_SPYDA_CREDITS = 1_000_000;

/** What a Spyda card's credits are for. */
export const SPYDA_CREDIT_KINDS = ['ai', 'download'] as const;
export type SpydaCreditKind = (typeof SPYDA_CREDIT_KINDS)[number];
export const SPYDA_KIND_LABEL: Record<SpydaCreditKind, string> = { ai: 'AI credits', download: 'Download credits' };
export const SPYDA_KIND_HINT: Record<SpydaCreditKind, string> = {
  ai: 'For AI work on Spyda: generating and editing designs, motion and more.',
  download: 'Normal credits for downloading designs and assets on Spyda.',
};
/** Quick picks for "what the credits can do"; admins can add their own. */
export const SPYDA_USE_SUGGESTIONS: Record<SpydaCreditKind, string[]> = {
  ai: ['AI flyer and graphic design', 'Motion design', 'Redesign from a reference', 'AI image generation', 'Brand assets', 'Social media posts'],
  download: ['Download finished designs', 'Download in HD', 'Templates', 'Brand asset files'],
};
export const MAX_SPYDA_USES = 12;

export type Product = {
  id: string;
  category: ProductCategory;
  title: string;
  summary: string;
  description: string;
  price: number; // NGN
  originalPrice?: number;
  delivery: Delivery;
  /** Private: only shown to buyers on their dashboard. */
  deliveryUrl?: string;
  /** For Spyda codes. */
  creditAmount?: number;
  /** Spyda cards: AI credits or download credits. */
  creditKind?: SpydaCreditKind;
  /** Spyda cards: what the credits can be used for, shown on the card page. */
  uses?: string[];
  /** Spyda cards: how many generated codes are left to sell (public, computed). */
  stockCount?: number;
  /** Shown before buying, e.g. "Delivered to your email within 24 hours". */
  deliveryNote?: string;
  hasImage: boolean;
  featured: boolean;
  published: boolean;
  soldOut: boolean;
  createdAt: number;
  updatedAt: number;
};

/** What the public sees: the private download link is removed. */
export type PublicProduct = Omit<Product, 'deliveryUrl'>;
