import type { Work } from './works';

/** Picture URL for a work. ?v=<updatedAt> lets the image be cached for a long time. */
export function workImageUrl(w: Pick<Work, 'id' | 'updatedAt'>): string {
  return `/api/works/${w.id}/image?v=${w.updatedAt}`;
}

export type Embed =
  | { type: 'iframe'; src: string }
  | { type: 'video'; src: string }
  | { type: 'link'; href: string };

/** Turns a video link into something the viewer can play inline. */
export function toEmbed(url: string): Embed {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');

    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      if (id) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
    }
    if (host.endsWith('youtube.com')) {
      const id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1];
      if (id) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = u.pathname.match(/(\d{6,})/)?.[1];
      if (id) return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
    }
    if (host === 'drive.google.com') {
      const id = u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] || u.searchParams.get('id');
      if (id) return { type: 'iframe', src: `https://drive.google.com/file/d/${id}/preview` };
    }
    if (/\.(mp4|webm|mov)$/i.test(u.pathname)) return { type: 'video', src: url };
  } catch {
    /* fall through */
  }
  return { type: 'link', href: url };
}

export const KIND_LABEL: Record<Work['kind'], string> = {
  image: 'Picture',
  video: 'Video',
  ebook: 'Ebook',
  link: 'Project',
};

export function linkLabel(w: Pick<Work, 'kind' | 'skill'>): string {
  if (w.kind === 'ebook') return 'Open the ebook';
  if (w.kind === 'video') return 'Watch the video';
  if (w.skill === 'development') return 'Open the live project';
  if (w.skill === 'automation') return 'See it in action';
  return 'Open link';
}
