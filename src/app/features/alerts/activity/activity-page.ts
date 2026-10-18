import {
  Component,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  resource,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { type ActivityEvent, DEFAULT_PAGE_SIZE } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { toApiError } from '../../../core/api/api';
import { AlertsApi } from '../../../core/data/insights-api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { indexProperties, loadAllProperties } from '../../../shared/properties/property-directory';
import { PropertySelect } from '../../../shared/properties/property-select';
import { Avatar } from '../../../ui/avatar';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { EmptyState } from '../../../ui/empty-state';
import { Field } from '../../../ui/field';
import { injectNow } from '../../../ui/format/now';
import { DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { Pagination } from '../../../ui/pagination';
import { Skeleton } from '../../../ui/skeleton';

/** Display name of whoever caused an event; Stayledger itself for system events. */
export function actorName(event: Pick<ActivityEvent, 'actor'>): string {
  if (event.actor.type === 'system') return 'Stayledger';
  return event.actor.name?.trim() || 'A team member';
}

/** Who did what, and what the system did on its own (syncs, conflicts), newest first. */
@Component({
  selector: 'app-activity-page',
  imports: [
    Avatar,
    Button,
    Callout,
    Card,
    DateTimePipe,
    EmptyState,
    Field,
    NgIcon,
    Pagination,
    PropertySelect,
    ReactiveFormsModule,
    RelativeTimePipe,
    RouterLink,
    Skeleton,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <p class="max-w-reading text-sm text-ink-muted">
          Changes made by your team and by Stayledger itself, such as imported bookings, failed
          syncs and detected conflicts.
        </p>
        <app-field label="Property" class="w-full sm:w-64">
          <app-property-select [formControl]="propertyControl" includeArchived />
        </app-field>
      </div>

      <app-card padding="none">
        @if (errorMessage(); as message) {
          <div class="p-5">
            <app-callout tone="danger" heading="Activity could not be loaded" role="alert">
              {{ message }}
              <div calloutActions>
                <button type="button" appButton size="sm" (click)="events.reload()">
                  Try again
                </button>
              </div>
            </app-callout>
          </div>
        } @else if (pageData(); as result) {
          @if (result.items.length) {
            <ol class="divide-y divide-line">
              @for (event of result.items; track event.id) {
                <li class="flex gap-3 px-5 py-3.5">
                  @if (event.actor.type === 'system') {
                    <span
                      class="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
                      aria-hidden="true"
                    >
                      <ng-icon name="lucideRadar" />
                    </span>
                  } @else {
                    <app-avatar [name]="actor(event)" />
                  }
                  <div class="min-w-0 flex-1 text-sm">
                    <p class="text-ink">
                      <span class="font-medium">{{ actor(event) }}</span>
                      <span class="text-ink-subtle"> · </span>
                      {{ event.summary }}
                    </p>
                    <p class="mt-0.5 flex flex-wrap gap-x-3 text-caption text-ink-subtle">
                      <time
                        [attr.datetime]="event.createdAt"
                        [attr.title]="event.createdAt | dateTime"
                        >{{ event.createdAt | relativeTime: now() }}</time
                      >
                      @if (propertyName(event); as name) {
                        <a
                          [routerLink]="['/app', orgId(), 'properties', event.propertyId]"
                          class="font-medium text-ink-muted hover:text-ink hover:underline"
                          >{{ name }}</a
                        >
                      }
                    </p>
                  </div>
                </li>
              }
            </ol>
            <div class="border-t border-line">
              <app-pagination
                [page]="result.page"
                [pageSize]="result.pageSize"
                [total]="result.total"
                (pageChange)="goToPage($event)"
              />
            </div>
          } @else if (propertyId()) {
            <p class="px-5 py-10 text-center text-sm text-ink-muted">
              No activity for this property yet.
              <button type="button" appButton variant="link" (click)="clearProperty()">
                Show all activity
              </button>
            </p>
          } @else {
            <app-empty-state
              icon="lucideScrollText"
              heading="No activity yet"
              description="Adding properties, connecting calendars and every sync that changes something will be recorded here."
            />
          }
        } @else {
          <div aria-busy="true" class="divide-y divide-line">
            <span class="sr-only">Loading activity</span>
            @for (row of [1, 2, 3, 4, 5, 6]; track row) {
              <div class="flex gap-3 px-5 py-3.5">
                <app-skeleton class="size-8 rounded-full" />
                <div class="flex-1 space-y-2">
                  <app-skeleton class="h-4 w-80 max-w-full" />
                  <app-skeleton class="h-3 w-32" />
                </div>
              </div>
            }
          </div>
        }
      </app-card>
    </div>
  `,
})
export class ActivityPage {
  private readonly api = inject(AlertsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query params. */
  readonly propertyId = input<string>();
  readonly page = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });

  protected readonly now = injectNow();
  protected readonly orgId = this.org.orgId;
  protected readonly actor = actorName;
  protected readonly propertyControl = new FormControl<string | null>(null);

  protected readonly events = resource({
    params: () => {
      const orgId = this.org.orgId();
      if (!orgId) return undefined;
      return {
        orgId,
        propertyId: this.propertyId() || undefined,
        page: Math.max(1, Math.trunc(this.page())),
      };
    },
    loader: ({ params }) =>
      this.api.activity(params.orgId, {
        propertyId: params.propertyId,
        page: params.page,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
  });
  private readonly properties = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId } : undefined;
    },
    loader: ({ params }) =>
      loadAllProperties(this.propertiesApi, params.orgId, { includeArchived: true }),
  });

  protected readonly pageData = computed(() =>
    this.events.hasValue() ? this.events.value() : null,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.events.error();
    return error ? toApiError(error).message : null;
  });
  private readonly propertyIndex = computed(() =>
    indexProperties(this.properties.hasValue() ? this.properties.value() : []),
  );

  constructor() {
    effect(() => {
      const id = this.propertyId() || null;
      if (this.propertyControl.value !== id)
        this.propertyControl.setValue(id, { emitEvent: false });
    });
    this.propertyControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((propertyId) => {
      if (propertyId !== (this.propertyId() || null)) this.navigate({ propertyId, page: null });
    });
  }

  protected propertyName(event: ActivityEvent): string | null {
    return event.propertyId ? (this.propertyIndex().get(event.propertyId)?.name ?? null) : null;
  }

  protected clearProperty(): void {
    this.navigate({ propertyId: null, page: null });
  }

  protected goToPage(page: number): void {
    this.navigate({ page: page > 1 ? page : null });
  }

  private navigate(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
