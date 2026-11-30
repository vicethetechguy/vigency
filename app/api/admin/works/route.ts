import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/admin-auth';
import { listWorks, parseWorkInput, saveWork } from '@/lib/works';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ works: await listWorks() });
  } catch (error) {
    console.error('List works failed', error);
    return NextResponse.json({ error: 'Could not load works. Check the Redis settings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = parseWorkInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const work = await saveWork(parsed.input);
    revalidatePath('/');
    revalidatePath(`/skills/${work.skill}`);
    return NextResponse.json({ work }, { status: 201 });
  } catch (error) {
    console.error('Create work failed', error);
    return NextResponse.json({ error: 'Could not save the work. Try again.' }, { status: 500 });
  }
}
