import { Component, computed, inject, input, resource } from '@angular/core';
import type { ExportFeed, Property } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { toApiError } from '../../../../core/api/api';
import { ExportFeedsApi } from '../../../../core/data/channels-api';
import { ComplianceApi } from '../../../../core/data/insights-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogService } from '../../../../ui/dialog';
import { EmptyState } from '../../../../ui/empty-state';
import { formatDate } from '../../../../ui/format/dates';
import { SectionHeading } from '../../../../ui/section-heading';
import { Skeleton } from '../../../../ui/skeleton';
import { ToastService } from '../../../../ui/toast';
import { AddExportFeedDialog, type AddExportFeedData } from './add-export-feed-dialog';
import { destinationName, exportDestinationOptions } from './export-destinations';
import { ExportFeedCard } from './export-feed-card';

/** "Your hub links": the calendars we publish for each platform to import. */
@Component({
  selector: 'app-export-feeds-section',
  imports: [Button, Callout, EmptyState, ExportFeedCard, NgIcon, SectionHeading, Skeleton],
  template: `
    <section>
      <app-section-heading
        heading="Your hub links"
        description="Paste one hub link into each platform’s calendar import. It carries every stay and block from your other platforms and manual entries, and leaves out that platform’s own bookings so they never echo back."
      >
        @if (canWrite() && feeds().length && canAdd()) {
          <button type="button" appButton size="sm" [disabled]="archived()" (click)="add()">
            <ng-icon name="lucidePlus" aria-hidden="true" />
            Add hub link
          </button>
        }
      </app-section-heading>

      @if (compliance(); as status) {
        @if (status.enforcementActive) {
          <app-callout
            tone="warning"
            heading="Night limit reached: the rest of the year is blocked"
            class="mb-4"
          >
            {{ property().name }} reached its night cap, so every hub link now also blocks the
            remaining nights of {{ status.year }}. Platforms close those dates the next time they
            read the link.
          </app-callout>
        } @else if (enforcementNote(); as note) {
          <p class="mb-4 text-caption text-ink-subtle">{{ note }}</p>
        }
      }

      @if (errorMessage(); as message) {
        <app-callout tone="danger" heading="Hub links could not be loaded" role="alert">
          {{ message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="feedsResource.reload()">
              Try again
            </button>
          </div>
        </app-callout>
      } @else if (feedsResource.hasValue()) {
        @if (feeds().length) {
          <div class="space-y-4">
            @for (feed of feeds(); track feed.id) {
              <app-export-feed-card
                [feed]="feed"
                [orgId]="orgId()"
                [canWrite]="canWrite() && !archived()"
                [timezone]="property().timezone"
                [demo]="property().isDemo"
                (changed)="replace($event)"
                (removed)="drop($event)"
              />
            }
          </div>
        } @else {
          <div class="ui-card">
            <app-empty-state
              icon="lucideLink"
              [level]="3"
              heading="No hub links yet"
              description="Create one link per platform and paste it into that platform’s calendar import, so dates booked elsewhere are blocked there too."
            >
              @if (canWrite()) {
                <button
                  type="button"
                  appButton
                  variant="primary"
                  [disabled]="archived()"
                  (click)="add()"
                >
                  Add hub link
                </button>
              }
            </app-empty-state>
          </div>
        }
      } @else {
        <div aria-busy="true" class="ui-card space-y-4 p-5">
          <span class="sr-only">Loading hub links</span>
          <app-skeleton class="h-4 w-32" />
          <app-skeleton class="h-9 w-full" />
          <app-skeleton class="h-4 w-2/3" />
        </div>
      }
    </section>
  `,
})
export class ExportFeedsSection {
  private readonly api = inject(ExportFeedsApi);
  private readonly complianceApi = inject(ComplianceApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly orgId = input.required<string>();
  readonly property = input.required<Property>();
  readonly canWrite = input(false);
  readonly archived = input(false);

  /** Edits to the property must not refetch its calendars. */
  private readonly propertyId = computed(() => this.property().id);

  protected readonly feedsResource = resource({
    params: () => ({ orgId: this.orgId(), propertyId: this.propertyId() }),
    loader: ({ params }) => this.api.list(params.orgId, { propertyId: params.propertyId }),
  });
  /** Only used to mention night-cap enforcement; the section works without it. */
  private readonly complianceResource = resource({
    params: () => ({ orgId: this.orgId(), propertyId: this.propertyId() }),
    loader: ({ params }) => this.complianceApi.property(params.orgId, params.propertyId),
  });

  protected readonly feeds = computed<readonly ExportFeed[]>(() =>
    this.feedsResource.hasValue() ? this.feedsResource.value() : [],
  );
  protected readonly compliance = computed(() =>
    this.complianceResource.hasValue() ? this.complianceResource.value() : null,
  );
  protected readonly enforcementNote = computed(() => {
    const status = this.compliance();
    if (!status?.settings.enforceInExportFeeds || !status.cap) return null;
    const buffer = status.settings.bufferNights
      ? ` (minus a ${status.settings.bufferNights}-night buffer)`
      : '';
    const reached = status.limitReachedOn
      ? ` Current bookings reach it on ${formatDate(status.limitReachedOn)}.`
      : '';
    return `Night-cap enforcement is on: once ${this.property().name} reaches its limit of ${status.cap} nights${buffer}, these links also block the rest of the year.${reached}`;
  });
  protected readonly canAdd = computed(() => exportDestinationOptions(this.feeds()).length > 0);
  protected readonly errorMessage = computed(() => {
    const error = this.feedsResource.error();
    return error ? toApiError(error).message : null;
  });

  protected add(): void {
    const ref = this.dialogs.open<ExportFeed, AddExportFeedData>(AddExportFeedDialog, {
      data: { orgId: this.orgId(), propertyId: this.property().id, existing: this.feeds() },
      size: 'lg',
    });
    ref.closed.subscribe((feed) => {
      if (!feed) return;
      this.feedsResource.update((feeds) => [...(feeds ?? []), feed]);
      this.toasts.success(`Hub link for ${destinationName(feed.destination)} created`, {
        message: 'Copy it and paste it into the platform’s calendar import.',
      });
    });
  }

  protected replace(updated: ExportFeed): void {
    this.feedsResource.update((feeds) =>
      (feeds ?? []).map((feed) => (feed.id === updated.id ? updated : feed)),
    );
  }

  protected drop(id: string): void {
    this.feedsResource.update((feeds) => (feeds ?? []).filter((feed) => feed.id !== id));
  }
}
