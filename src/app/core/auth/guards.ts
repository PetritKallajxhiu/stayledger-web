import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import type { Permission } from '@stayledger/contracts';
import { lastOrgId, OrgContext } from '../org/org-context';
import { SessionStore } from './session-store';

// `inject()` only works synchronously inside the guard's injection context, so
// every guard resolves its dependencies before the first `await`.

/** Signed-in users only; others go to sign-in and come back afterwards. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = await inject(SessionStore).ensureLoaded();
  if (session) return true;
  return router.createUrlTree(['/signin'], { queryParams: { returnUrl: state.url } });
};

/** Signed-out users only (sign-in, sign-up); signed-in users go to the app. */
export const guestGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const session = await inject(SessionStore).ensureLoaded();
  return session ? router.createUrlTree(['/app']) : true;
};

/** `/app` entry point: open the last used workspace, or start onboarding. */
export const appEntryGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const session = await inject(SessionStore).ensureLoaded();
  if (!session) return router.createUrlTree(['/signin']);
  const memberships = session.memberships;
  if (!memberships.length) return router.createUrlTree(['/app/onboarding']);
  const remembered = lastOrgId();
  const target = memberships.find((m) => m.organizationId === remembered) ?? memberships[0]!;
  return router.createUrlTree(['/app', target.organizationId, 'dashboard']);
};

/**
 * Resolves `:orgId` into the {@link OrgContext}. Unknown workspaces fall back to
 * `/app/onboarding` when the user has none left, otherwise to `/app`; the
 * fallback never points back at the same failing workspace, so it cannot loop.
 */
export const orgGuard: CanActivateFn = async (route) => {
  const router = inject(Router);
  const session = inject(SessionStore);
  const context = inject(OrgContext);
  const orgId = route.paramMap.get('orgId');
  await session.ensureLoaded();
  if (!orgId || !session.membership(orgId)) return router.createUrlTree(['/app']);
  try {
    await context.activate(orgId);
    return true;
  } catch {
    // Membership changed since the session was loaded (removed from the workspace).
    const fresh = await session.refresh();
    const fallback = fresh?.memberships.find((m) => m.organizationId !== orgId);
    return router.createUrlTree(
      fallback ? ['/app', fallback.organizationId, 'dashboard'] : ['/app/onboarding'],
    );
  }
};

/** Hides routes the member's role cannot use (the API enforces the same rule). */
export function permissionGuard(permission: Permission): CanActivateFn {
  return (route) => {
    const context = inject(OrgContext);
    const router = inject(Router);
    if (context.can(permission)) return true;
    const orgId = route.parent?.paramMap.get('orgId') ?? context.orgId();
    return router.createUrlTree(orgId ? ['/app', orgId, 'dashboard'] : ['/app']);
  };
}
