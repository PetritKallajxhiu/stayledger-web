import { inject } from '@angular/core';
import { toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { OrgContext } from '../../core/org/org-context';
import { ToastService } from '../../ui/toast';

/**
 * Returns a function that ends the session on this device and clears local
 * state; it resolves `false` (after an error toast) when the API call fails.
 * Call it in an injection context; navigate afterwards as the page needs.
 */
export function injectSignOut(): () => Promise<boolean> {
  const authApi = inject(AuthApi);
  const session = inject(SessionStore);
  const org = inject(OrgContext);
  const toasts = inject(ToastService);
  return async () => {
    try {
      await authApi.signOut();
    } catch (error) {
      toasts.error('Could not sign out', { message: toApiError(error).message });
      return false;
    }
    session.set(null);
    org.clear();
    return true;
  };
}
