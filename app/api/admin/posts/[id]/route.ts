import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { deletePost, getPost, parsePostInput, savePost } from '@/lib/posts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const parsed = parsePostInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const post = await savePost(parsed.input, id);
    revalidatePath('/blog');
    revalidatePath(`/blog/${post.slug}`);
    return NextResponse.json({ post });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') return NextResponse.json({ error: 'This post no longer exists.' }, { status: 404 });
    console.error('Update post failed', error);
    return NextResponse.json({ error: 'Could not save the post.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const post = await getPost(id);
    await deletePost(id);
    revalidatePath('/blog');
    if (post) revalidatePath(`/blog/${post.slug}`);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete post failed', error);
    return NextResponse.json({ error: 'Could not delete the post.' }, { status: 500 });
  }
}
