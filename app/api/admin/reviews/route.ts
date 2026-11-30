import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { getRecentReviews } from '@/lib/engagement';
import { listWorks } from '@/lib/works';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const [reviews, works] = await Promise.all([getRecentReviews(200), listWorks()]);
    const titles = Object.fromEntries(works.map((w) => [w.id, w.title]));
    return NextResponse.json({ reviews: reviews.map((r) => ({ ...r, workTitle: titles[r.workId] ?? 'Deleted project' })) });
  } catch (error) {
    console.error('List reviews failed', error);
    return NextResponse.json({ error: 'Could not load reviews.' }, { status: 500 });
  }
}
