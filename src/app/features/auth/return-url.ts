/** Where people land after signing in when no safe return URL was given. */
export const DEFAULT_RETURN_URL = '/app';

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/**
 * The `returnUrl` query parameter, if it is a path inside this app; anything
 * else falls back to `/app`, so a crafted sign-in link can never send people
 * to another site. Rejected: absolute URLs, protocol-relative `//host` and
 * `/\host` (browsers treat a backslash like a slash), and control characters
 * that URL parsers strip (`/\t/host`).
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/')) return DEFAULT_RETURN_URL;
  if (value.startsWith('//') || value.startsWith('/\\')) return DEFAULT_RETURN_URL;
  if (hasControlCharacter(value)) return DEFAULT_RETURN_URL;
  return value;
}
