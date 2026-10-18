import { computed, inject, Service, signal } from '@angular/core';
import type { AuthSession, MembershipSummary } from '@stayledger/contracts';
import { toApiError } from '../api/api';
import { AuthApi } from '../data/auth-api';

/**
 * The signed-in user's session, as known to the browser.
 *
 * `undefined` = not loaded yet, `null` = signed out. The session itself lives
 * in an httpOnly cookie that scripts cannot read; this store only mirrors
 * what `GET /auth/session` returns.
 */
@Service()
export class SessionStore {
  private readonly authApi = inject(AuthApi);
  private readonly state = signal<AuthSession | null | undefined>(undefined);
  private pending: Promise<AuthSession | null> | null = null;

  readonly session = this.state.asReadonly();
  readonly user = computed(() => this.state()?.user ?? null);
  readonly memberships = computed<MembershipSummary[]>(() => this.state()?.memberships ?? []);
  readonly isAuthenticated = computed(() => !!this.state());
  readonly isLoaded = computed(() => this.state() !== undefined);

  /** Loads the session once; concurrent callers share the same request. */
  ensureLoaded(): Promise<AuthSession | null> {
    const current = this.state();
    if (current !== undefined) return Promise.resolve(current);
    return this.refresh();
  }

  refresh(): Promise<AuthSession | null> {
    this.pending ??= this.authApi
      .session()
      .then((session) => {
        this.state.set(session);
        return session;
      })
      .catch((error: unknown) => {
        const apiError = toApiError(error);
        if (apiError.status === 401) {
          this.state.set(null);
          return null;
        }
        throw apiError;
      })
      .finally(() => {
        this.pending = null;
      });
    return this.pending;
  }

  set(session: AuthSession | null): void {
    this.state.set(session);
  }

  /** Called when the API reports the session has ended (401 on an authenticated call). */
  markSignedOut(): void {
    this.state.set(null);
  }

  membership(orgId: string): MembershipSummary | null {
    return this.memberships().find((m) => m.organizationId === orgId) ?? null;
  }
}
