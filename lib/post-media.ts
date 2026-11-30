import type { Post } from './posts';

export function postImageUrl(p: Pick<Post, 'id' | 'updatedAt'>): string {
  return `/api/posts/${p.id}/image?v=${p.updatedAt}`;
}
