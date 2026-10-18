import { Component, computed, DestroyRef, inject, input, resource } from '@angular/core';
import type { ChannelConnection, Property } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogService } from '../../../../ui/dialog';
import { EmptyState } from '../../../../ui/empty-state';
import { SectionHeading } from '../../../../ui/section-heading';
import { Skeleton } from '../../../../ui/skeleton';
import { ToastService } from '../../../../ui/toast';
import { ConnectCalendarDialog, type ConnectCalendarData } from './connect-calendar-dialog';
import { ConnectionCard } from './connection-card';

/** How long after connecting we look again, to show the first sync's result. */
const FIRST_SYNC_REFRESH_MS = 5000;

/** "Imported calendars": the platform calendars this property reads. */
@Component({
  selector: 'app-imported-calendars-section',
  imports: [Button, Callout, ConnectionCard, EmptyState, NgIcon, SectionHeading, Skeleton],
  template: `
    <section>
      <app-section-heading
        heading="Imported calendars"
        description="Calendar links we read from each platform on a schedule. We flag double bookings and broken links; we cannot stop a platform from taking a booking."
      >
        @if (canWrite() && connections().length) {
          <button type="button" appButton size="sm" [disabled]="archived()" (click)="connect()">
            <ng-icon name="lucidePlus" aria-hidden="true" />
            Connect a calendar
          </button>
        }
      </app-section-heading>

      @if (errorMessage(); as message) {
        <app-callout tone="danger" heading="Calendars could not be loaded" role="alert">
          {{ message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="connectionsResource.reload()">
              Try again
            </button>
          </div>
        </app-callout>
      } @else if (connectionsResource.hasValue()) {
        @if (connections().length) {
          <div class="space-y-4">
            @for (connection of connections(); track connection.id) {
              <app-connection-card
                [connection]="connection"
                [orgId]="orgId()"
                [propertyName]="property().name"
                [timezone]="property().timezone"
                [canWrite]="canWrite()"
                [canSync]="canSync()"
                [archived]="archived()"
                (changed)="replace($event)"
                (removed)="drop($event)"
              />
            }
          </div>
        } @else {
          <div class="ui-card">
            <app-empty-state
              icon="lucideCalendarRange"
              [level]="3"
              heading="No calendars connected yet"
              description="Paste each platform’s calendar export link, so bookings and blocked dates from every platform land in one place."
            >
              @if (canWrite()) {
                <button
                  type="button"
                  appButton
                  variant="primary"
                  [disabled]="archived()"
                  (click)="connect()"
                >
                  Connect a calendar
                </button>
              }
            </app-empty-state>
          </div>
        }
      } @else {
        <div aria-busy="true" class="ui-card space-y-4 p-5">
          <span class="sr-only">Loading calendars</span>
          <div class="flex justify-between">
            <app-skeleton class="h-4 w-40" />
            <app-skeleton class="h-5 w-20 rounded-full" />
          </div>
          <app-skeleton class="h-3 w-56" />
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            @for (cell of [1, 2, 3, 4]; track cell) {
              <app-skeleton class="h-8" />
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class ImportedCalendarsSection {
  private readonly api = inject(ConnectionsApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly orgId = input.required<string>();
  readonly property = input.required<Property>();
  readonly canWrite = input(false);
  readonly canSync = input(false);
  readonly archived = input(false);

  /** Edits to the property must not refetch its calendars. */
  private readonly propertyId = computed(() => this.property().id);

  protected readonly connectionsResource = resource({
    params: () => ({ orgId: this.orgId(), propertyId: this.propertyId() }),
    loader: ({ params }) => this.api.list(params.orgId, { propertyId: params.propertyId }),
  });
  protected readonly connections = computed<readonly ChannelConnection[]>(() =>
    this.connectionsResource.hasValue() ? this.connectionsResource.value() : [],
  );
  protected readonly errorMessage = computed(() => {
    const error = this.connectionsResource.error();
    return error ? toApiError(error).message : null;
  });

  private refreshTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.refreshTimer));
  }

  /** Opens the connect flow; resolves once the dialog closes. */
  connect(): Promise<void> {
    const ref = this.dialogs.open<ChannelConnection, ConnectCalendarData>(ConnectCalendarDialog, {
      data: {
        orgId: this.orgId(),
        property: this.property(),
        connectedChannels: this.connections().map((c) => c.channel),
      },
      size: 'lg',
    });
    return new Promise((resolve) => {
      ref.closed.subscribe((connection) => {
        resolve();
        if (!connection) return;
        this.connectionsResource.update((list) => [...(list ?? []), connection]);
        this.toasts.success('Calendar connected', {
          message: 'The first sync is running. Its status updates here in a few seconds.',
        });
        clearTimeout(this.refreshTimer);
        this.refreshTimer = setTimeout(
          () => this.connectionsResource.reload(),
          FIRST_SYNC_REFRESH_MS,
        );
      });
    });
  }

  protected replace(updated: ChannelConnection): void {
    this.connectionsResource.update((list) =>
      (list ?? []).map((c) => (c.id === updated.id ? updated : c)),
    );
  }

  protected drop(id: string): void {
    this.connectionsResource.update((list) => (list ?? []).filter((c) => c.id !== id));
  }
}
