import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { deleteReview } from '@/lib/engagement';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    await deleteReview(id);
    revalidatePath('/testimonials');
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete review failed', error);
    return NextResponse.json({ error: 'Could not delete the review.' }, { status: 500 });
  }
}
