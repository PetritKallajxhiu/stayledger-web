import { Component, computed, inject, resource, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMonitor } from '@ng-icons/lucide';
import type { SessionInfo } from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { AccountApi } from '../../../core/data/auth-api';
import { Badge } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { DialogService } from '../../../ui/dialog';
import { injectNow } from '../../../ui/format/now';
import { DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { Skeleton } from '../../../ui/skeleton';
import { Table, TableScroll } from '../../../ui/table';
import { ToastService } from '../../../ui/toast';
import { injectSignOut } from '../../auth/sign-out';

/** This device first, then the most recently active. */
export function sortSessions(sessions: readonly SessionInfo[]): SessionInfo[] {
  return [...sessions].sort(
    (a, b) => Number(b.current) - Number(a.current) || b.lastSeenAt.localeCompare(a.lastSeenAt),
  );
}

/** Devices signed in to this account: sign out here, revoke one, or sign out all others. */
@Component({
  selector: 'app-sessions-card',
  imports: [
    Badge,
    Button,
    Callout,
    Card,
    DateTimePipe,
    NgIcon,
    RelativeTimePipe,
    Skeleton,
    Table,
    TableScroll,
  ],
  viewProviders: [provideIcons({ lucideMonitor })],
  template: `
    <app-card
      heading="Where you are signed in"
      description="Sign out of devices you no longer use or do not recognise."
      padding="none"
    >
      @if (hasOthers()) {
        <button
          cardActions
          type="button"
          appButton
          size="sm"
          [loading]="busy() === 'others'"
          (click)="signOutOthers()"
        >
          Sign out other sessions
        </button>
      }
      @if (sessions.error(); as error) {
        <div class="p-5">
          <app-callout tone="danger" heading="Your sessions could not be loaded" role="alert">
            {{ error.message }}
            <div calloutActions>
              <button type="button" appButton size="sm" (click)="sessions.reload()">
                Try again
              </button>
            </div>
          </app-callout>
        </div>
      } @else if (sessions.hasValue()) {
        <app-table-scroll label="Signed-in sessions">
          <table appTable>
            <caption class="sr-only">
              Signed-in sessions
            </caption>
            <thead>
              <tr>
                <th scope="col">Device</th>
                <th scope="col">Last active</th>
                <th scope="col">Signed in</th>
                <th scope="col"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (session of sorted(); track session.id) {
                <tr>
                  <th scope="row" class="font-normal">
                    <span class="flex items-center gap-2.5 whitespace-nowrap">
                      <ng-icon name="lucideMonitor" class="text-ink-subtle" aria-hidden="true" />
                      <span class="font-medium text-ink">{{ session.device }}</span>
                      @if (session.current) {
                        <app-badge tone="success" dot>This device</app-badge>
                      }
                    </span>
                  </th>
                  <td class="whitespace-nowrap text-ink-muted">
                    @if (session.current) {
                      Now
                    } @else {
                      <time
                        [attr.datetime]="session.lastSeenAt"
                        [title]="session.lastSeenAt | dateTime"
                        >{{ session.lastSeenAt | relativeTime: now() }}</time
                      >
                    }
                  </td>
                  <td class="whitespace-nowrap text-ink-muted">
                    <time
                      [attr.datetime]="session.createdAt"
                      [title]="session.createdAt | dateTime"
                      >{{ session.createdAt | relativeTime: now() }}</time
                    >
                  </td>
                  <td class="text-right">
                    <button
                      type="button"
                      appButton
                      variant="ghost"
                      size="sm"
                      [attr.aria-label]="
                        session.current
                          ? 'Sign out of this device'
                          : 'Sign out of ' + session.device
                      "
                      [loading]="busy() === session.id"
                      (click)="session.current ? signOutHere() : revoke(session)"
                    >
                      Sign out
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </app-table-scroll>
      } @else {
        <div class="divide-y divide-line" aria-busy="true">
          <span class="sr-only">Loading sessions</span>
          @for (row of [1, 2]; track row) {
            <div class="flex items-center gap-3 px-4 py-3">
              <app-skeleton class="size-4 rounded-full" />
              <app-skeleton class="h-3.5 w-40" />
              <app-skeleton class="ml-auto h-3.5 w-20" />
            </div>
          }
        </div>
      }
    </app-card>
  `,
})
export class SessionsCard {
  private readonly accountApi = inject(AccountApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly endSession = injectSignOut();

  protected readonly now = injectNow(60_000);
  protected readonly sessions = resource({
    loader: () =>
      this.accountApi.sessions().catch((error: unknown) => {
        throw toApiError(error);
      }),
  });
  protected readonly sorted = computed(() =>
    this.sessions.hasValue() ? sortSessions(this.sessions.value()) : [],
  );
  protected readonly hasOthers = computed(() => this.sorted().some((s) => !s.current));
  /** Session id, `'others'` or `'here'` while that sign-out runs. */
  protected readonly busy = signal<string | null>(null);

  /** Re-reads the list, e.g. after a password change signed other devices out. */
  reload(): void {
    this.sessions.reload();
  }

  protected async revoke(session: SessionInfo): Promise<void> {
    if (this.busy()) return;
    this.busy.set(session.id);
    try {
      await this.accountApi.revokeSession(session.id);
      this.sessions.update((list) => list?.filter((s) => s.id !== session.id));
      this.toasts.success(`Signed out of ${session.device}`);
    } catch (error) {
      this.toasts.error('Could not sign out that session', {
        message: toApiError(error).message,
      });
    } finally {
      this.busy.set(null);
    }
  }

  protected async signOutOthers(): Promise<void> {
    if (this.busy()) return;
    const confirmed = await this.dialogs.confirm({
      heading: 'Sign out every other session?',
      message:
        'Every other browser and device signed in to your account is signed out straight away. This device stays signed in.',
      confirmLabel: 'Sign out others',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('others');
    try {
      await this.accountApi.revokeOtherSessions();
      this.sessions.update((list) => list?.filter((s) => s.current));
      this.toasts.success('Other sessions signed out');
    } catch (error) {
      this.toasts.error('Could not sign out other sessions', {
        message: toApiError(error).message,
      });
    } finally {
      this.busy.set(null);
    }
  }

  protected async signOutHere(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('here');
    if (await this.endSession()) {
      await this.router.navigate(['/signin']);
    }
    this.busy.set(null);
  }
}
