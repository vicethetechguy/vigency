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
export const SPYDA_CREDIT_AMOUNTS = [500, 1000, 2800] as const;
export type SpydaCredit = (typeof SPYDA_CREDIT_AMOUNTS)[number];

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
  creditAmount?: SpydaCredit;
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
