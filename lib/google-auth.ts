import crypto from 'node:crypto';

/**
 * "Continue with Google" (OAuth 2.0 authorization code flow, server side).
 *
 * Needs two environment variables from Google Cloud Console → APIs & Services → Credentials
 * (OAuth client ID, type "Web application"):
 *   GOOGLE_CLIENT_ID
 *   GOOGLE_CLIENT_SECRET
 * and this Authorized redirect URI on that client:
 *   https://<your-domain>/api/auth/google/callback
 */

export const OAUTH_COOKIE = 'vg_oauth';

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function siteOrigin(request: Request): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
}

export function redirectUri(request: Request): string {
  return `${siteOrigin(request)}/api/auth/google/callback`;
}

/** Only same-site paths are allowed as a return address. */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/dashboard';
  return value.slice(0, 500);
}

export function newState(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function googleAuthUrl(state: string, redirect: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirect,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
    include_granted_scopes: 'true',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export type GoogleProfile = { sub: string; email: string; name: string };

/** Swaps the one-time code for the signed-in Google account's verified email and name. */
export async function fetchGoogleProfile(code: string, redirect: string): Promise<GoogleProfile> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirect,
      grant_type: 'authorization_code',
    }),
    cache: 'no-store',
  });
  const token = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; error?: string };
  if (!tokenRes.ok || !token.access_token) throw new Error(`token: ${token.error || tokenRes.status}`);

  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: 'no-store',
  });
  const info = (await infoRes.json().catch(() => ({}))) as { sub?: string; email?: string; email_verified?: boolean; name?: string; given_name?: string };
  if (!infoRes.ok || !info.sub || !info.email) throw new Error('userinfo');
  if (info.email_verified === false) throw new Error('unverified');
  return {
    sub: info.sub,
    email: info.email.trim().toLowerCase(),
    name: (info.name || info.given_name || info.email.split('@')[0]).trim().slice(0, 60),
  };
}
