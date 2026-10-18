import { Component, computed, inject, linkedSignal, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import type { Paginated, Property, Reservation } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { PropertiesApi } from '../../core/data/properties-api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { indexProperties, loadAllProperties } from '../../shared/properties/property-directory';
import { openReservationForm } from '../../shared/reservations/reservation-form';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Card } from '../../ui/card';
import { DialogService } from '../../ui/dialog';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { Pagination } from '../../ui/pagination';
import { Skeleton } from '../../ui/skeleton';
import {
  type CheckInSort,
  clearFilters,
  filtersToListQuery,
  filtersToQueryParams,
  hasActiveFilters,
  parseReservationFilters,
  type ReservationFilters,
  sameFilters,
  updateFilters,
} from './reservation-filters';
import { ReservationFiltersBar } from './reservation-filters-bar';
import { ReservationsTable } from './reservations-table';

const EMPTY_LOOKUP: ReadonlyMap<string, Property> = new Map();

/** Every reservation and block, filterable and linkable through the URL. */
@Component({
  selector: 'app-reservations-list-page',
  imports: [
    Button,
    Callout,
    Card,
    EmptyState,
    NgIcon,
    PageHeader,
    Pagination,
    ReservationFiltersBar,
    ReservationsTable,
    RouterLink,
    Skeleton,
  ],
  template: `
    <app-page-header
      heading="Reservations"
      description="Stays and blocked dates from every connected calendar, plus the ones your team enters."
    >
      @if (canWrite()) {
        <button type="button" appButton variant="primary" (click)="create()">
          <ng-icon name="lucidePlus" aria-hidden="true" />
          New reservation
        </button>
      }
    </app-page-header>

    <div class="space-y-4">
      <app-reservation-filters-bar
        [filters]="filters()"
        (changed)="update($event)"
        (cleared)="clear()"
      />

      @if (errorMessage(); as message) {
        <app-callout tone="danger" heading="Reservations could not be loaded" role="alert">
          {{ message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="list.reload()">Try again</button>
          </div>
        </app-callout>
      } @else if (shown(); as page) {
        <app-card
          padding="none"
          class="overflow-hidden transition-opacity"
          [class.opacity-60]="list.isLoading()"
          [attr.aria-busy]="list.isLoading() ? 'true' : null"
        >
          @if (page.items.length) {
            <app-reservations-table
              [reservations]="page.items"
              [properties]="propertyLookup()"
              [sort]="filters().sort"
              [caption]="caption()"
              (sortChange)="setSort($event)"
            />
          } @else if (filtered()) {
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-6 text-sm">
              <p class="text-ink-muted">No reservations match these filters.</p>
              <button type="button" appButton variant="link" size="sm" (click)="clear()">
                Clear filters
              </button>
            </div>
          } @else {
            <app-empty-state
              icon="lucideCalendarDays"
              heading="No reservations yet"
              description="Stays appear here when a platform calendar syncs. You can also record direct bookings and blocked dates yourself."
            >
              @if (canWrite()) {
                <button type="button" appButton variant="primary" (click)="create()">
                  New reservation
                </button>
              }
              <a appButton [routerLink]="['/app', orgId(), 'properties']">Connect a calendar</a>
            </app-empty-state>
          }
          <div [class.hidden]="!page.total" class="border-t border-line">
            <app-pagination
              [page]="page.page"
              [pageSize]="page.pageSize"
              [total]="page.total"
              (pageChange)="goToPage($event)"
            />
          </div>
        </app-card>
      } @else {
        <app-card padding="none" aria-busy="true">
          <span class="sr-only">Loading reservations…</span>
          <div class="h-9 border-b border-line bg-surface-muted"></div>
          @for (row of skeletonRows; track $index) {
            <div class="flex items-center gap-6 border-b border-line px-4 py-3.5 last:border-b-0">
              <app-skeleton class="h-4 w-28" />
              <app-skeleton class="h-4 w-32" />
              <app-skeleton class="hidden h-4 w-20 sm:block" />
              <app-skeleton class="hidden h-4 w-36 md:block" />
              <app-skeleton class="ml-auto h-5 w-20 rounded-full" />
            </div>
          }
        </app-card>
      }
    </div>
  `,
})
export class ReservationsListPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly org = inject(OrgContext);
  private readonly api = inject(ReservationsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly dialogs = inject(DialogService);

  protected readonly skeletonRows = Array.from({ length: 6 });
  protected readonly orgId = computed(() => this.org.orgId() ?? '');
  protected readonly canWrite = computed(() => this.org.can('reservations:write'));

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly filters = computed(() => parseReservationFilters(this.query()), {
    equal: sameFilters,
  });
  protected readonly filtered = computed(() => hasActiveFilters(this.filters()));

  protected readonly list = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId, query: filtersToListQuery(this.filters()) } : undefined;
    },
    loader: ({ params }) => this.api.list(params.orgId, params.query),
  });
  /** The previous page stays visible while the next one loads. */
  protected readonly shown = linkedSignal<
    Paginated<Reservation> | undefined,
    Paginated<Reservation> | undefined
  >({
    source: () => (this.list.hasValue() ? this.list.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  private readonly properties = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) =>
      loadAllProperties(this.propertiesApi, params, { includeArchived: true }),
  });
  protected readonly propertyLookup = computed(() =>
    this.properties.hasValue() ? indexProperties(this.properties.value()) : EMPTY_LOOKUP,
  );

  protected readonly errorMessage = computed(() => {
    const error = this.list.error();
    return error ? toApiError(error).message : null;
  });
  protected readonly caption = computed(() => {
    const page = this.shown();
    const order = this.filters().sort === 'checkIn' ? 'earliest' : 'latest';
    return page
      ? `Reservations, sorted by check-in date, ${order} first, page ${page.page}`
      : 'Reservations';
  });

  protected update(patch: Partial<ReservationFilters>): void {
    this.navigate(updateFilters(this.filters(), patch), 'search' in patch);
  }

  protected setSort(sort: CheckInSort): void {
    this.update({ sort });
  }

  protected goToPage(page: number): void {
    this.update({ page });
  }

  protected clear(): void {
    this.navigate(clearFilters(this.filters()), false);
  }

  protected async create(): Promise<void> {
    const saved = await openReservationForm(this.dialogs, {
      orgId: this.org.requireOrgId(),
      propertyId: this.filters().propertyId ?? undefined,
    });
    if (saved) this.list.reload();
  }

  /** Typing in the search box replaces the history entry instead of adding one per keystroke pause. */
  private navigate(filters: ReservationFilters, replaceUrl: boolean): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: filtersToQueryParams(filters),
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
