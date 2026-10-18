import { inject, Service } from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
  TitleStrategy,
} from '@angular/router';
import { OrgContext } from '../core/org/org-context';
import { PRIMARY_NAV, SECONDARY_NAV } from './nav-items';

export const PRODUCT_NAME = 'Stayledger';
const SEPARATOR = ' · ';
const NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

/** "Calendar · Canal Ways · Stayledger": page, workspace (when known), product. */
export function composeTitle(page: string, workspace: string | null): string {
  return [page, workspace, PRODUCT_NAME].filter(Boolean).join(SEPARATOR);
}

/** The deepest `/app/:orgId` route snapshot, or null outside the workspace area. */
function workspaceRoute(root: ActivatedRouteSnapshot): ActivatedRouteSnapshot | null {
  let found: ActivatedRouteSnapshot | null = null;
  for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
    if (route.paramMap.has('orgId')) found = route;
  }
  return found;
}

/**
 * Gives every page a unique document title (WCAG 2.4.2):
 * - a route `title` wins: "Add property · Canal Ways · Stayledger" inside a
 *   workspace, "Sign in · Stayledger" elsewhere;
 * - workspace pages without one fall back to their navigation label
 *   ("Calendar · Canal Ways · Stayledger");
 * - other routes are left alone: the marketing pages set their own title
 *   and meta tags through `Seo`.
 */
@Service()
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly org = inject(OrgContext);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const routeTitle = this.buildTitle(snapshot);
    const inWorkspace = workspaceRoute(snapshot.root) !== null;
    const workspace = inWorkspace ? (this.org.organization()?.name ?? null) : null;
    if (routeTitle) {
      this.title.setTitle(composeTitle(routeTitle, workspace));
      return;
    }
    if (!inWorkspace) return;
    const segment = new URL(snapshot.url, 'http://local').pathname.split('/')[3] ?? '';
    const page = NAV.find((item) => item.path === segment)?.label ?? 'Workspace';
    this.title.setTitle(composeTitle(page, workspace));
  }
}
