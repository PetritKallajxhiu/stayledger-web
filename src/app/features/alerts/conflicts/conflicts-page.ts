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
import { ActivatedRoute, Router } from '@angular/router';
import { type Conflict, CONFLICT_STATUSES, type ConflictStatus } from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { ReservationsApi } from '../../../core/data/reservations-api';
import { OrgContext } from '../../../core/org/org-context';
import { indexProperties, loadAllProperties } from '../../../shared/properties/property-directory';
import { PropertySelect } from '../../../shared/properties/property-select';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { EmptyState } from '../../../ui/empty-state';
import { Field } from '../../../ui/field';
import { injectNow } from '../../../ui/format/now';
import { Pagination } from '../../../ui/pagination';
import { Skeleton } from '../../../ui/skeleton';
import { CONFLICT_STATUS_META, ConflictCard } from './conflict-card';

const PAGE_SIZE = 10;

function parseConflictStatus(value: string | undefined): ConflictStatus {
  return (CONFLICT_STATUSES as readonly string[]).includes(value ?? '')
    ? (value as ConflictStatus)
    : 'open';
}

/** Overlapping stays found across calendars, open ones first. */
@Component({
  selector: 'app-conflicts-page',
  imports: [
    Button,
    Callout,
    ConflictCard,
    EmptyState,
    Field,
    Pagination,
    PropertySelect,
    ReactiveFormsModule,
    Skeleton,
  ],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <fieldset class="ui-segmented">
          <legend class="sr-only">Conflict status</legend>
          @for (option of statuses; track option) {
            <label>
              <input
                type="radio"
                name="conflict-status"
                [value]="option"
                [checked]="statusFilter() === option"
                (change)="setStatus(option)"
              />
              {{ statusMeta[option].label }}
            </label>
          }
        </fieldset>
        <app-field label="Property" class="w-full sm:w-64">
          <app-property-select [formControl]="propertyControl" includeArchived />
        </app-field>
      </div>

      @if (errorMessage(); as message) {
        <app-callout tone="danger" heading="Conflicts could not be loaded" role="alert">
          {{ message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="conflicts.reload()">
              Try again
            </button>
          </div>
        </app-callout>
      } @else if (pageData(); as result) {
        @if (result.items.length) {
          <div class="space-y-4">
            @for (conflict of result.items; track conflict.id) {
              <app-conflict-card
                [conflict]="conflict"
                [orgId]="orgId() ?? ''"
                [propertyName]="propertyName(conflict)"
                [canWrite]="canWrite()"
                [now]="now()"
                (dismissed)="onDismissed($event)"
              />
            }
          </div>
          <div class="ui-card">
            <app-pagination
              [page]="result.page"
              [pageSize]="result.pageSize"
              [total]="result.total"
              (pageChange)="goToPage($event)"
            />
          </div>
        } @else if (statusFilter() === 'open' && !propertyId()) {
          <div class="ui-card">
            <app-empty-state
              icon="lucideCircleCheck"
              heading="No open conflicts"
              description="We compare every calendar after each sync and list overlapping stays here. Calendar links lag behind the platforms, so keep your calendars connected and healthy."
            />
          </div>
        } @else {
          <p class="ui-card px-5 py-10 text-center text-sm text-ink-muted">
            No {{ statusMeta[statusFilter()].label.toLowerCase() }} conflicts
            {{ propertyId() ? 'for this property' : '' }}.
            <button type="button" appButton variant="link" (click)="clearFilters()">
              Show open conflicts for all properties
            </button>
          </p>
        }
      } @else {
        <div aria-busy="true" class="space-y-4">
          <span class="sr-only">Loading conflicts</span>
          @for (card of [1, 2]; track card) {
            <div class="ui-card space-y-3 p-5">
              <app-skeleton class="h-4 w-56" />
              <app-skeleton class="h-3 w-72 max-w-full" />
              <div class="grid gap-3 sm:grid-cols-2">
                <app-skeleton class="h-24 rounded-control" />
                <app-skeleton class="h-24 rounded-control" />
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ConflictsPage {
  private readonly api = inject(ReservationsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query params. */
  readonly status = input<string>();
  readonly propertyId = input<string>();
  readonly page = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });

  protected readonly now = injectNow();
  protected readonly orgId = this.org.orgId;
  protected readonly canWrite = computed(() => this.org.can('reservations:write'));
  protected readonly statuses = CONFLICT_STATUSES;
  protected readonly statusMeta = CONFLICT_STATUS_META;
  protected readonly statusFilter = computed(() => parseConflictStatus(this.status()));
  protected readonly propertyControl = new FormControl<string | null>(null);

  protected readonly conflicts = resource({
    params: () => {
      const orgId = this.org.orgId();
      if (!orgId) return undefined;
      return {
        orgId,
        status: this.statusFilter(),
        propertyId: this.propertyId() || undefined,
        page: Math.max(1, Math.trunc(this.page())),
      };
    },
    loader: ({ params }) =>
      this.api.conflicts(params.orgId, {
        status: params.status,
        propertyId: params.propertyId,
        page: params.page,
        pageSize: PAGE_SIZE,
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
    this.conflicts.hasValue() ? this.conflicts.value() : null,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.conflicts.error();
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

  protected propertyName(conflict: Conflict): string | null {
    return this.propertyIndex().get(conflict.propertyId)?.name ?? null;
  }

  protected setStatus(status: ConflictStatus): void {
    this.navigate({ status: status === 'open' ? null : status, page: null });
  }

  protected clearFilters(): void {
    this.navigate({ status: null, propertyId: null, page: null });
  }

  protected goToPage(page: number): void {
    this.navigate({ page: page > 1 ? page : null });
  }

  /** A dismissed conflict leaves the open list; elsewhere it updates in place. */
  protected onDismissed(updated: Conflict): void {
    const filter = this.statusFilter();
    this.conflicts.update((current) =>
      current
        ? {
            ...current,
            items:
              filter === updated.status
                ? current.items.map((c) => (c.id === updated.id ? updated : c))
                : current.items.filter((c) => c.id !== updated.id),
            total: filter === updated.status ? current.total : current.total - 1,
          }
        : current,
    );
  }

  private navigate(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
