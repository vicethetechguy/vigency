import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { deleteWork, getWork, parseWorkInput, saveWork } from '@/lib/works';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const existing = await getWork(id);
    if (!existing) return NextResponse.json({ error: 'This work no longer exists.' }, { status: 404 });
    const parsed = parseWorkInput(await request.json().catch(() => null), existing.hasImage);
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const work = await saveWork(parsed.input, id);
    revalidatePath('/');
    revalidatePath(`/skills/${work.skill}`);
    if (existing.skill !== work.skill) revalidatePath(`/skills/${existing.skill}`);
    return NextResponse.json({ work });
  } catch (error) {
    console.error('Update work failed', error);
    return NextResponse.json({ error: 'Could not save the work. Try again.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  try {
    const removed = await deleteWork(id);
    revalidatePath('/');
    if (removed) revalidatePath(`/skills/${removed.skill}`);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete work failed', error);
    return NextResponse.json({ error: 'Could not delete the work. Try again.' }, { status: 500 });
  }
}
