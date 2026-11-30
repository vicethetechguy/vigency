/**
 * Server-side check of a Supabase access token: asks Supabase who the token
 * belongs to. A token the browser made up, or one from another project, fails.
 */

export type SupabaseIdentity = { id: string; email: string; name: string };

export async function verifySupabaseToken(accessToken: string): Promise<SupabaseIdentity | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || !accessToken || accessToken.length > 4000) return null;

  const res = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const user = (await res.json().catch(() => null)) as {
    id?: string;
    email?: string;
    email_confirmed_at?: string | null;
    confirmed_at?: string | null;
    user_metadata?: { full_name?: string; name?: string };
  } | null;
  if (!user?.id || !user.email) return null;
  if (!user.email_confirmed_at && !user.confirmed_at) return null; // must confirm their email first

  const email = user.email.trim().toLowerCase();
  const name = (user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0]).trim().slice(0, 60);
  return { id: user.id, email, name };
}
