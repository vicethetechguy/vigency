import { NextResponse } from 'next/server';
import { currentUser, rateLimit, sameOrigin } from '@/lib/auth';
import { getBootcamp } from '@/lib/bootcamps';
import { isBuyable } from '@/lib/courses';
import { startCoursePayment } from '@/lib/course-payments';
import { isEnrolled, recordEnrollment } from '@/lib/enrollments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Starts payment for a course. Free courses enrol straight away. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Bad origin.' }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Sign in to get this course.' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const bootcampId = typeof body?.courseId === 'string' ? body.courseId : '';
  if (!(await rateLimit(`checkout:${user.id}`, 20, 3600))) {
    return NextResponse.json({ error: 'Too many checkout attempts. Try again later.' }, { status: 429 });
  }

  try {
    const bootcamp = bootcampId ? await getBootcamp(bootcampId) : null;
    if (!bootcamp || bootcamp.status === 'draft') return NextResponse.json({ error: 'This course is not available.' }, { status: 404 });
    if (await isEnrolled(user.id, bootcamp.id)) return NextResponse.json({ enrolled: true, redirect: '/dashboard' });
    if (!isBuyable(bootcamp)) return NextResponse.json({ error: 'This course is fully booked.' }, { status: 409 });

    if (bootcamp.price === 0) {
      await recordEnrollment({
        reference: `free-${user.id}-${bootcamp.id}`,
        userId: user.id,
        name: user.name,
        email: user.email,
        bootcampId: bootcamp.id,
        courseTitle: bootcamp.title,
        amountNGN: 0,
        paidAt: Date.now(),
      });
      return NextResponse.json({ enrolled: true, redirect: `/dashboard?paid=${bootcamp.id}` });
    }

    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const { authorizationUrl } = await startCoursePayment({ bootcamp, user, origin });
    return NextResponse.json({ authorizationUrl });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_CONFIGURED') {
      return NextResponse.json({ error: 'Payments are not set up yet. Please contact Vigency.' }, { status: 503 });
    }
    console.error('Course checkout failed', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not start checkout.' }, { status: 502 });
  }
}
