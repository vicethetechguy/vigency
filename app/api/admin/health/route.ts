import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { redisPing } from '@/lib/redis';
import { supabaseReachable } from '@/lib/supabase-verify';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Which live settings are working. Admin only; never returns secret values. */
export async function GET(request: Request) {
  if (!isAdmin(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [database, supabaseCheck] = await Promise.all([redisPing(), supabaseReachable()]);
  return NextResponse.json(
    {
      database,
      supabase: supabaseCheck,
      paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || null,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
