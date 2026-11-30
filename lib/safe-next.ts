/** Only same-site paths are allowed as a return address after signing in. */
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/dashboard';
  return value.slice(0, 500);
}
