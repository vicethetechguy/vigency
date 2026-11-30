import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { listEnrollments } from '@/lib/enrollments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return NextResponse.json({ enrollments: await listEnrollments() });
  } catch (error) {
    console.error('List enrollments failed', error);
    return NextResponse.json({ error: 'Could not load enrolments.' }, { status: 500 });
  }
}
