import { computed, inject, Service, signal } from '@angular/core';
import {
  hasPermission,
  type Organization,
  type Permission,
  type Role,
} from '@stayledger/contracts';
import { SessionStore } from '../auth/session-store';
import { OrganizationsApi } from '../data/organizations-api';

const LAST_ORG_KEY = 'stayledger:last-org';

/**
 * The workspace the user is currently working in, resolved from the `:orgId`
 * route parameter. Permissions here only shape the UI; the API enforces them.
 */
@Service()
export class OrgContext {
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly session = inject(SessionStore);

  private readonly current = signal<Organization | null>(null);

  readonly organization = this.current.asReadonly();
  readonly orgId = computed(() => this.current()?.id ?? null);
  readonly role = computed<Role | null>(() => {
    const id = this.orgId();
    return id ? (this.session.membership(id)?.role ?? null) : null;
  });

  can(permission: Permission): boolean {
    const role = this.role();
    return role ? hasPermission(role, permission) : false;
  }

  /** Requires an active organization; use inside org-scoped routes only. */
  requireOrgId(): string {
    const id = this.orgId();
    if (!id) throw new Error('No active organization');
    return id;
  }

  async activate(orgId: string): Promise<Organization> {
    if (this.current()?.id === orgId) return this.current() as Organization;
    const organization = await this.orgsApi.get(orgId);
    this.current.set(organization);
    rememberLastOrg(orgId);
    return organization;
  }

  async reload(): Promise<void> {
    const id = this.orgId();
    if (id) this.current.set(await this.orgsApi.get(id));
  }

  /** Replace the cached organization after an update. */
  set(organization: Organization): void {
    this.current.set(organization);
  }

  clear(): void {
    this.current.set(null);
  }
}

function rememberLastOrg(orgId: string): void {
  try {
    localStorage.setItem(LAST_ORG_KEY, orgId);
  } catch {
    // Storage can be unavailable (private mode); remembering the last workspace is a convenience only.
  }
}

export function lastOrgId(): string | null {
  try {
    return localStorage.getItem(LAST_ORG_KEY);
  } catch {
    return null;
  }
}
