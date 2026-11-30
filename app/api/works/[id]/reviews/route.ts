import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { currentUser, rateLimit, sameOrigin } from '@/lib/auth';
import { getWorkReviews, parseReviewInput, saveReview, summarise } from '@/lib/engagement';
import { getPublishedWork } from '@/lib/works';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Reviews without user ids (those stay private). */
const publicReview = ({ userId: _u, ...r }: Awaited<ReturnType<typeof getWorkReviews>>[number]) => r;

export async function GET(_request: Request, { params }: Ctx) {
  const { id } = await params;
  try {
    const reviews = await getWorkReviews(id);
    const user = await currentUser();
    const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
    return NextResponse.json(
      { reviews: reviews.map(publicReview), summary: summarise(reviews), mine: mine ? publicReview(mine) : null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ reviews: [], summary: summarise([]), mine: null });
  }
}

export async function POST(request: Request, { params }: Ctx) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to leave a review.' }, { status: 401 });
  const { id } = await params;

  const parsed = parseReviewInput(await request.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (!(await rateLimit(`review:${user.id}`, 20, 3600))) {
    return NextResponse.json({ error: 'You’ve posted a lot of reviews. Try again later.' }, { status: 429 });
  }

  try {
    const work = await getPublishedWork(id);
    if (!work) return NextResponse.json({ error: 'This project no longer exists.' }, { status: 404 });
    const review = await saveReview(work.id, user, parsed);
    revalidatePath('/testimonials');
    return NextResponse.json({ review: publicReview(review) }, { status: 201 });
  } catch (error) {
    console.error('Save review failed', error);
    return NextResponse.json({ error: 'Could not post your review. Try again.' }, { status: 500 });
  }
}
