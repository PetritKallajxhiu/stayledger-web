import { Component, computed, inject, input, numberAttribute, resource } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DEFAULT_PAGE_SIZE, SYNC_RUN_STATUSES, type SyncRunStatus } from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { ConnectionsApi } from '../../../core/data/channels-api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { loadAllProperties } from '../../../shared/properties/property-directory';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { Field } from '../../../ui/field';
import { SelectInput } from '../../../ui/form-controls';
import { Pagination } from '../../../ui/pagination';
import { Skeleton } from '../../../ui/skeleton';
import { SYNC_RUN_STATUS_META } from '../sync/sync-run-text';
import { type SyncRunProperty, SyncRunTable } from '../sync/sync-run-table';

function parseStatus(value: string | undefined): SyncRunStatus | null {
  return (SYNC_RUN_STATUSES as readonly string[]).includes(value ?? '')
    ? (value as SyncRunStatus)
    : null;
}

/** Every time we read a calendar, across the workspace, newest first. */
@Component({
  selector: 'app-sync-history',
  imports: [Button, Callout, Card, Field, Pagination, SelectInput, Skeleton, SyncRunTable],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <p class="max-w-reading text-sm text-ink-muted">
          Each row is one read of a platform’s calendar: when it happened, what the platform
          answered and what changed in Stayledger as a result.
        </p>
        <app-field label="Result" class="w-full sm:w-52">
          <select appSelect (change)="setStatus($event)">
            <option value="" [selected]="!filter()">All results</option>
            @for (option of statuses; track option) {
              <option [value]="option" [selected]="filter() === option">
                {{ meta[option].label }}
              </option>
            }
          </select>
        </app-field>
      </div>

      <app-card padding="none">
        @if (errorMessage(); as message) {
          <div class="p-5">
            <app-callout tone="danger" heading="Sync history could not be loaded" role="alert">
              {{ message }}
              <div calloutActions>
                <button type="button" appButton size="sm" (click)="runs.reload()">Try again</button>
              </div>
            </app-callout>
          </div>
        } @else if (pageData(); as result) {
          @if (result.items.length) {
            <app-sync-run-table
              [runs]="result.items"
              [properties]="properties()"
              caption="Sync history"
            />
            <div class="border-t border-line">
              <app-pagination
                [page]="result.page"
                [pageSize]="result.pageSize"
                [total]="result.total"
                (pageChange)="goToPage($event)"
              />
            </div>
          } @else if (filter(); as current) {
            <p class="px-5 py-10 text-center text-sm text-ink-muted">
              No syncs with the result “{{ meta[current].label }}”.
              <button type="button" appButton variant="link" (click)="clearStatus()">
                Show all results
              </button>
            </p>
          } @else {
            <p class="px-5 py-10 text-center text-sm text-ink-muted">
              No syncs yet. They appear here once a property has a connected calendar.
            </p>
          }
        } @else {
          <div aria-busy="true" class="divide-y divide-line">
            <span class="sr-only">Loading sync history</span>
            @for (row of [1, 2, 3, 4, 5, 6]; track row) {
              <div class="flex items-center gap-6 px-4 py-3.5">
                <app-skeleton class="h-4 w-32" />
                <app-skeleton class="h-4 w-36" />
                <app-skeleton class="h-5 w-20 rounded-full" />
                <app-skeleton class="ml-auto hidden h-4 w-40 sm:block" />
              </div>
            }
          </div>
        }
      </app-card>
    </div>
  `,
})
export class SyncHistory {
  private readonly connectionsApi = inject(ConnectionsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query params. */
  readonly status = input<string>();
  readonly page = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });

  protected readonly statuses = SYNC_RUN_STATUSES;
  protected readonly meta = SYNC_RUN_STATUS_META;
  protected readonly filter = computed(() => parseStatus(this.status()));

  protected readonly runs = resource({
    params: () => {
      const orgId = this.org.orgId();
      if (!orgId) return undefined;
      return { orgId, status: this.filter(), page: Math.max(1, Math.trunc(this.page())) };
    },
    loader: ({ params }) =>
      this.connectionsApi.syncRuns(params.orgId, {
        status: params.status ?? undefined,
        page: params.page,
        pageSize: DEFAULT_PAGE_SIZE,
      }),
  });
  private readonly propertyList = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId } : undefined;
    },
    loader: ({ params }) =>
      loadAllProperties(this.propertiesApi, params.orgId, { includeArchived: true }),
  });

  /** Waits for the property names too, so rows never flash "Unknown property". */
  protected readonly pageData = computed(() =>
    this.runs.hasValue() && !this.propertyList.isLoading() ? this.runs.value() : null,
  );
  protected readonly properties = computed<ReadonlyMap<string, SyncRunProperty>>(() => {
    const orgId = this.org.orgId();
    const list = this.propertyList.hasValue() ? this.propertyList.value() : [];
    return new Map(
      list.map((property) => [
        property.id,
        { name: property.name, link: ['/app', orgId, 'properties', property.id, 'calendars'] },
      ]),
    );
  });
  protected readonly errorMessage = computed(() => {
    const error = this.runs.error();
    return error ? toApiError(error).message : null;
  });

  protected setStatus(event: Event): void {
    const value = parseStatus((event.target as HTMLSelectElement).value);
    this.navigate({ status: value, page: null });
  }

  protected clearStatus(): void {
    this.navigate({ status: null, page: null });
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
