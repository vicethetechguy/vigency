import { getPost, getPostImage } from '@/lib/posts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Serves a blog post's cover. Pages add ?v=<updatedAt>, so it can be cached for a long time. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, dataUrl] = await Promise.all([getPost(id), getPostImage(id)]).catch(() => [null, null]);
  if (!post || !dataUrl) return new Response('Not found', { status: 404 });
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(match[2], 'base64'), {
    headers: { 'Content-Type': match[1], 'Cache-Control': 'public, max-age=31536000, immutable' },
  });
}
