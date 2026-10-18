import { Component, computed, inject, input, resource } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toApiError } from '../../../core/api/api';
import { ConnectionsApi } from '../../../core/data/channels-api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { indexProperties, loadAllProperties } from '../../../shared/properties/property-directory';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { EmptyState } from '../../../ui/empty-state';
import { Skeleton } from '../../../ui/skeleton';
import { Stat } from '../../../ui/stat';
import {
  byUrgency,
  filterCount,
  HEALTH_FILTER_LABELS,
  HEALTH_FILTERS,
  type HealthFilter,
  matchesHealthFilter,
  parseHealthFilter,
  summarizeHealth,
} from './connection-health';
import { type ConnectionRow, ConnectionTable } from './connection-table';

/** Every imported calendar in the workspace, most urgent first, filterable by health. */
@Component({
  selector: 'app-integration-connections',
  imports: [Button, Callout, Card, ConnectionTable, EmptyState, RouterLink, Skeleton, Stat],
  template: `
    @if (errorMessage(); as message) {
      <app-callout tone="danger" heading="Calendar connections could not be loaded" role="alert">
        {{ message }}
        <div calloutActions>
          <button type="button" appButton size="sm" (click)="data.reload()">Try again</button>
        </div>
      </app-callout>
    } @else if (rows(); as all) {
      @let s = summary();
      <div class="space-y-6">
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          <app-stat label="Calendars" [value]="s.total" hint="Imported across properties" />
          <app-stat
            label="Needs attention"
            [value]="s.attention"
            hint="Failing, stale or needing review"
          />
          <app-stat
            label="Healthy"
            [value]="s.healthy"
            [hint]="s.pending ? s.pending + ' waiting for a first sync' : 'Last sync succeeded'"
          />
          <app-stat label="Paused" [value]="s.paused" hint="Not being read" />
        </div>

        @if (all.length) {
          <fieldset class="ui-segmented max-w-full flex-wrap">
            <legend class="sr-only">Show calendars</legend>
            @for (option of filters; track option) {
              <label>
                <input
                  type="radio"
                  name="health-filter"
                  [value]="option"
                  [checked]="filter() === option"
                  (change)="setFilter(option)"
                />
                {{ labels[option] }}
                <span class="tabular-nums text-ink-subtle">{{ count(option) }}</span>
              </label>
            }
          </fieldset>
        }

        <app-card padding="none">
          @if (visible().length) {
            <app-connection-table
              [rows]="visible()"
              [orgId]="orgId() ?? ''"
              [caption]="'Calendar connections: ' + labels[filter()]"
            />
          } @else if (all.length) {
            <p class="px-5 py-10 text-center text-sm text-ink-muted">
              No calendars in “{{ labels[filter()] }}”.
              <button type="button" appButton variant="link" (click)="setFilter('all')">
                Show all calendars
              </button>
            </p>
          } @else {
            <app-empty-state
              icon="lucidePlug"
              heading="No calendars connected yet"
              description="Each property reads one calendar link per platform. Open a property and connect its Airbnb, Booking.com or other calendars."
            >
              <a appButton variant="primary" [routerLink]="['/app', orgId(), 'properties']"
                >Go to properties</a
              >
            </app-empty-state>
          }
        </app-card>
      </div>
    } @else {
      <div aria-busy="true" class="space-y-6">
        <span class="sr-only">Loading calendar connections</span>
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          @for (stat of [1, 2, 3, 4]; track stat) {
            <app-skeleton class="h-24 rounded-card" />
          }
        </div>
        <app-skeleton class="h-8 w-80 max-w-full" />
        <div class="ui-card divide-y divide-line">
          @for (row of [1, 2, 3, 4, 5]; track row) {
            <div class="flex items-center gap-6 px-4 py-3.5">
              <app-skeleton class="h-4 w-40" />
              <app-skeleton class="h-4 w-20" />
              <app-skeleton class="h-5 w-20 rounded-full" />
              <app-skeleton class="ml-auto hidden h-4 w-24 sm:block" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class IntegrationConnections {
  private readonly connectionsApi = inject(ConnectionsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query param. */
  readonly health = input<string>();

  protected readonly orgId = this.org.orgId;
  protected readonly filters = HEALTH_FILTERS;
  protected readonly labels = HEALTH_FILTER_LABELS;
  protected readonly filter = computed(() => parseHealthFilter(this.health()));

  protected readonly data = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId } : undefined;
    },
    loader: async ({ params }) => {
      const [connections, properties] = await Promise.all([
        this.connectionsApi.list(params.orgId),
        loadAllProperties(this.propertiesApi, params.orgId, { includeArchived: true }),
      ]);
      const lookup = indexProperties(properties);
      return connections.map<ConnectionRow>((connection) => ({
        connection,
        property: lookup.get(connection.propertyId) ?? null,
      }));
    },
  });
  protected readonly rows = computed(() =>
    this.data.hasValue() ? byUrgency(this.data.value(), (row) => row.property?.name ?? '') : null,
  );
  protected readonly summary = computed(() =>
    summarizeHealth((this.rows() ?? []).map((row) => row.connection)),
  );
  protected readonly visible = computed(() =>
    (this.rows() ?? []).filter((row) => matchesHealthFilter(row.connection, this.filter())),
  );
  protected readonly errorMessage = computed(() => {
    const error = this.data.error();
    return error ? toApiError(error).message : null;
  });

  protected count(filter: HealthFilter): number {
    return filterCount(this.summary(), filter);
  }

  protected setFilter(filter: HealthFilter): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { health: filter === 'all' ? null : filter },
      queryParamsHandling: 'merge',
    });
  }
}
