import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ROLE_LABELS } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { SessionStore } from '../core/auth/session-store';
import { OrgContext } from '../core/org/org-context';
import { initials } from '../ui/avatar';
import { Menu, type MenuAction } from '../ui/menu';

const CREATE_WORKSPACE = 'create-workspace';

/** Current workspace with a menu to switch to another membership or create one. */
@Component({
  selector: 'app-workspace-switcher',
  imports: [Menu, NgIcon],
  host: { class: 'block' },
  template: `
    <app-menu
      class="w-full"
      label="Switch workspace"
      variant="bare"
      triggerClass="flex w-full items-center gap-2.5 rounded-control border border-line bg-surface px-2.5 py-2 text-left shadow-xs transition-colors hover:border-line-strong"
      [items]="items()"
      (selected)="select($event)"
    >
      <span
        class="flex size-7 shrink-0 items-center justify-center rounded-control bg-brand-700 text-[0.6875rem] font-semibold text-white"
        aria-hidden="true"
        >{{ monogram() }}</span
      >
      <span class="min-w-0 flex-1">
        <span class="sr-only">Workspace:</span>
        <span class="block truncate text-sm font-medium text-ink">{{ name() }}</span>
        <span class="block truncate text-caption text-ink-subtle">{{ detail() }}</span>
      </span>
      <ng-icon name="lucideChevronsUpDown" class="shrink-0 text-ink-subtle" aria-hidden="true" />
    </app-menu>
  `,
})
export class WorkspaceSwitcher {
  private readonly session = inject(SessionStore);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);

  protected readonly name = computed(() => this.org.organization()?.name ?? 'Workspace');
  protected readonly monogram = computed(() => initials(this.name()));
  protected readonly detail = computed(() => {
    const role = this.org.role();
    const plan = this.org.organization()?.plan.name;
    return [role ? ROLE_LABELS[role] : null, plan ? `${plan} plan` : null]
      .filter(Boolean)
      .join(' · ');
  });

  protected readonly items = computed<MenuAction[]>(() => [
    ...this.session.memberships().map((m) => ({
      id: m.organizationId,
      label: m.organizationName,
      description: ROLE_LABELS[m.role],
      current: m.organizationId === this.org.orgId(),
    })),
    { id: CREATE_WORKSPACE, label: 'Create workspace', icon: 'lucidePlus', separatorBefore: true },
  ]);

  protected select(id: string): void {
    if (id === CREATE_WORKSPACE) {
      void this.router.navigate(['/app', 'onboarding']);
    } else if (id !== this.org.orgId()) {
      void this.router.navigate(['/app', id, 'dashboard']);
    }
  }
}
