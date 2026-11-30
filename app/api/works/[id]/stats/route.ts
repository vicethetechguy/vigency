import { NextResponse } from 'next/server';
import { clientIp, currentUser, rateLimit, sameOrigin } from '@/lib/auth';
import { addView, getStats, toggleLike } from '@/lib/engagement';
import { getPublishedWork } from '@/lib/works';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Views, likes and whether the signed-in learner liked it. */
export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const user = await currentUser();
    return NextResponse.json(await getStats(id, user?.id), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ views: 0, likes: 0, liked: false });
  }
}

/**
 * { action: "view" } counts a visit (at most once per network per project per hour).
 * { action: "like" } toggles a like for the signed-in learner.
 */
export async function POST(request: Request, { params }: Ctx) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const { id } = await params;
  const body = await request.json().catch(() => null);

  try {
    const work = await getPublishedWork(id);
    if (!work) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    if (body?.action === 'view') {
      if (await rateLimit(`view:${id}:${clientIp(request)}`, 1, 3600)) await addView(id);
      return NextResponse.json({ ok: true });
    }
    if (body?.action === 'like') {
      const user = await currentUser();
      if (!user) return NextResponse.json({ error: 'Sign in to save favourites.' }, { status: 401 });
      return NextResponse.json(await toggleLike(id, user.id));
    }
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (error) {
    console.error('Work stats failed', error);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
