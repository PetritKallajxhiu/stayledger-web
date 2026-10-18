import { INVITATION_TTL_DAYS } from '@stayledger/contracts';

const KEY = 'stayledger:pending-invitation';
const MAX_AGE_MS = INVITATION_TTL_DAYS * 86_400_000;

interface Stored {
  token: string;
  savedAt: number;
}

function isStored(value: unknown): value is Stored {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Stored).token === 'string' &&
    typeof (value as Stored).savedAt === 'number'
  );
}

/**
 * Remembers the invitation someone is creating an account for. The
 * verification email links to `/verify-email`, not back to the invitation, so
 * after confirming the address we send them to the invitation again instead
 * of to an empty onboarding screen.
 */
export function rememberPendingInvitation(token: string, now = Date.now()): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ token, savedAt: now } satisfies Stored));
  } catch {
    // Storage can be unavailable (private mode); the invitation email still works.
  }
}

/** Returns and forgets the remembered invitation, unless it is older than an invitation lives. */
export function takePendingInvitation(now = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!isStored(value) || now - value.savedAt > MAX_AGE_MS) return null;
    return value.token;
  } catch {
    return null;
  }
}
