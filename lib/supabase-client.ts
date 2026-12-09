"use client";

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Browser Supabase client for email + password sign in / sign up. Supabase only proves who the
 * person is; the app then swaps the Supabase token for its own session cookie
 * (POST /api/auth/supabase), so the rest of the site works the same as before.
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
 */

let client: SupabaseClient | null = null;

export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Turns a Supabase session into a Vigency session cookie. */
export async function exchangeSession(accessToken: string): Promise<void> {
  const res = await fetch('/api/auth/supabase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not sign you in.');
}

/** Human-readable versions of Supabase's auth errors. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'That email and password don’t match.';
  if (m.includes('email not confirmed')) return 'Confirm your email first. We sent you a link when you signed up.';
  if (m.includes('user already registered')) return 'That email already has an account. Sign in instead.';
  if (m.includes('password should be')) return 'Use a password of at least 8 characters.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Wait a few minutes and try again.';
  if (m.includes('failed to fetch') || m.includes('networkerror') || m.includes('load failed')) return 'We can’t reach the sign-in service right now. Please try again later.';
  return message;
}
