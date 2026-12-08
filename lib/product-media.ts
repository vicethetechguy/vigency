import type { Delivery, PublicProduct } from './product-types';

export function productImageUrl(p: Pick<PublicProduct, 'id' | 'updatedAt'>): string {
  return `/api/products/${p.id}/image?v=${p.updatedAt}`;
}

/** What the buyer is told about delivery before paying. */
export function deliveryText(p: Pick<PublicProduct, 'delivery' | 'deliveryNote' | 'creditAmount'>): string {
  if (p.deliveryNote) return p.deliveryNote;
  const map: Record<Delivery, string> = {
    spyda_code: `Scratch your ${p.creditAmount?.toLocaleString() ?? ''} credit Spyda card on your dashboard right after payment.`,
    download: 'Your download link unlocks on your dashboard right after payment.',
    manual: 'We deliver it to your email within 24 hours. Track it on your dashboard.',
  };
  return map[p.delivery];
}
