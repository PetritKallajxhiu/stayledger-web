import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { OrgContext } from '../core/org/org-context';
import { IconButton } from '../ui/button';
import { Wordmark } from '../ui/wordmark';
import { type NavItem, PRIMARY_NAV, SECONDARY_NAV } from './nav-items';
import { UserMenu } from './user-menu';
import { WorkspaceSwitcher } from './workspace-switcher';

/**
 * Workspace navigation. Rendered fixed on desktop and inside a modal drawer
 * on smaller screens (where it also offers a close button).
 */
@Component({
  selector: 'app-sidebar',
  imports: [
    IconButton,
    NgIcon,
    RouterLink,
    RouterLinkActive,
    UserMenu,
    WorkspaceSwitcher,
    Wordmark,
  ],
  host: { class: 'flex h-full flex-col' },
  template: `
    <div class="flex h-14 shrink-0 items-center justify-between px-4">
      <a
        [routerLink]="base() + '/dashboard'"
        class="rounded-control"
        aria-label="Stayledger, go to dashboard"
      >
        <app-wordmark />
      </a>
      @if (drawer) {
        <button
          type="button"
          appIconButton="Close navigation"
          variant="ghost"
          size="sm"
          (click)="drawer.close()"
        >
          <ng-icon name="lucideX" aria-hidden="true" />
        </button>
      }
    </div>

    <div class="px-3">
      <app-workspace-switcher />
    </div>

    <nav aria-label="Main" class="mt-5 flex-1 overflow-y-auto px-3 pb-4">
      @for (section of sections; track $index) {
        @if (!$first) {
          <div class="mx-2.5 my-4 h-px bg-line" role="presentation"></div>
        }
        <ul class="space-y-0.5">
          @for (item of section; track item.path) {
            <li>
              <a
                [routerLink]="base() + '/' + item.path"
                routerLinkActive
                ariaCurrentWhenActive="page"
                class="group flex h-9 items-center gap-2.5 rounded-control px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:text-ink aria-[current=page]:shadow-sm aria-[current=page]:ring-1 aria-[current=page]:ring-line"
              >
                <ng-icon
                  [name]="item.icon"
                  size="1rem"
                  class="text-ink-subtle group-aria-[current=page]:text-brand-600"
                  aria-hidden="true"
                />
                {{ item.label }}
              </a>
            </li>
          }
        </ul>
      }
    </nav>

    <div class="shrink-0 border-t border-line p-3">
      <app-user-menu />
    </div>
  `,
})
export class Sidebar {
  private readonly org = inject(OrgContext);
  /** Present when the sidebar is shown as the mobile drawer. */
  protected readonly drawer = inject(DialogRef, { optional: true });

  protected readonly sections: readonly (readonly NavItem[])[] = [PRIMARY_NAV, SECONDARY_NAV];

  /** Absolute, so links resolve the same inside the drawer dialog. Strings keep RouterLink inputs stable. */
  protected readonly base = computed(() => `/app/${this.org.orgId() ?? ''}`);
}
