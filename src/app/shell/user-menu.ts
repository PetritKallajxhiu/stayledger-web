import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { toApiError } from '../core/api/api';
import { SessionStore } from '../core/auth/session-store';
import { AuthApi } from '../core/data/auth-api';
import { OrgContext } from '../core/org/org-context';
import { Avatar } from '../ui/avatar';
import { Menu, type MenuAction } from '../ui/menu';
import { ToastService } from '../ui/toast';

const ITEMS: readonly MenuAction[] = [
  { id: 'account', label: 'Account settings', icon: 'lucideUserCog' },
  { id: 'sign-out', label: 'Sign out', icon: 'lucideLogOut', separatorBefore: true },
];

/** Signed-in user with account settings and sign-out. */
@Component({
  selector: 'app-user-menu',
  imports: [Avatar, Menu, NgIcon],
  host: { class: 'block' },
  template: `
    <app-menu
      class="w-full"
      label="Account"
      variant="bare"
      triggerClass="flex w-full items-center gap-2.5 rounded-control px-2 py-2 text-left transition-colors hover:bg-surface-sunken"
      [heading]="name()"
      [description]="email()"
      [items]="items"
      (selected)="select($event)"
    >
      <app-avatar [name]="name()" />
      <span class="min-w-0 flex-1">
        <span class="sr-only">Account:</span>
        <span class="block truncate text-sm font-medium text-ink">{{ name() }}</span>
        <span class="block truncate text-caption text-ink-subtle">{{ email() }}</span>
      </span>
      <ng-icon name="lucideChevronsUpDown" class="shrink-0 text-ink-subtle" aria-hidden="true" />
    </app-menu>
  `,
})
export class UserMenu {
  private readonly session = inject(SessionStore);
  private readonly org = inject(OrgContext);
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  protected readonly items = ITEMS;
  protected readonly name = computed(() => this.session.user()?.name ?? '');
  protected readonly email = computed(() => this.session.user()?.email ?? '');

  protected select(id: string): void {
    if (id === 'account') {
      void this.router.navigate(['/app', this.org.requireOrgId(), 'settings', 'account']);
    } else if (id === 'sign-out') {
      void this.signOut();
    }
  }

  private async signOut(): Promise<void> {
    try {
      await this.authApi.signOut();
    } catch (error) {
      this.toasts.error('Could not sign out', { message: toApiError(error).message });
      return;
    }
    this.session.set(null);
    this.org.clear();
    await this.router.navigate(['/signin']);
  }
}
