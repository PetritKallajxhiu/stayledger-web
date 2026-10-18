import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { type Property, UNIT_TYPE_LABELS } from '@stayledger/contracts';
import { ComplianceLevelBadge } from '../../../shared/properties/compliance-level-badge';
import { Badge } from '../../../ui/badge';
import { CountPipe } from '../../../ui/format/pipes';
import { HealthBadge } from '../../../ui/health-badge';
import { Table, TableScroll } from '../../../ui/table';
import { countryName } from '../../../shared/locale/region-options';

/** Properties with their calendar, booking, conflict and night-cap figures. */
@Component({
  selector: 'app-property-table',
  imports: [
    Badge,
    ComplianceLevelBadge,
    CountPipe,
    HealthBadge,
    NgIcon,
    RouterLink,
    Table,
    TableScroll,
  ],
  template: `
    <app-table-scroll [label]="caption()">
      <table appTable stickyFirstColumn>
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">Property</th>
            <th scope="col">Location</th>
            <th scope="col">Type</th>
            <th scope="col">Calendars</th>
            <th scope="col" class="num">Upcoming stays</th>
            <th scope="col" class="num">Open conflicts</th>
            <th scope="col">Night cap</th>
          </tr>
        </thead>
        <tbody>
          @for (property of properties(); track property.id) {
            <tr>
              <th scope="row" class="min-w-52 font-normal">
                <div class="flex items-start gap-2.5">
                  <span
                    class="mt-1 size-2.5 shrink-0 rounded-full"
                    [style.background-color]="property.color"
                    aria-hidden="true"
                  ></span>
                  <div class="min-w-0">
                    <a
                      [routerLink]="['/app', orgId(), 'properties', property.id]"
                      class="font-medium text-ink hover:underline"
                      >{{ property.name }}</a
                    >
                    @if (property.nickname || property.isDemo) {
                      <span class="mt-0.5 flex flex-wrap items-center gap-1.5 text-ink-subtle">
                        {{ property.nickname }}
                        @if (property.isDemo) {
                          <app-badge tone="info">Demo</app-badge>
                        }
                      </span>
                    }
                  </div>
                </div>
              </th>
              <td class="whitespace-nowrap">
                {{ property.address.city
                }}<span class="text-ink-subtle">, {{ country(property.address.country) }}</span>
              </td>
              <td class="whitespace-nowrap">{{ unitTypes[property.unitType] }}</td>
              <td>
                @if (property.stats.connections) {
                  <span class="flex flex-wrap items-center gap-2">
                    <span class="tabular-nums">{{ property.stats.connections | count }}</span>
                    @if (property.stats.syncHealth; as health) {
                      <app-health-badge [health]="health" />
                    }
                  </span>
                } @else {
                  <span class="text-ink-subtle">None yet</span>
                }
              </td>
              <td class="num">{{ property.stats.upcomingReservations | count }}</td>
              <td class="num">
                @if (property.stats.openConflicts) {
                  <a
                    [routerLink]="['/app', orgId(), 'alerts', 'conflicts']"
                    [queryParams]="{ propertyId: property.id }"
                    class="inline-flex items-center gap-1 font-semibold text-danger-700 hover:underline"
                  >
                    <ng-icon name="lucideTriangleAlert" aria-hidden="true" />
                    {{ property.stats.openConflicts | count }}
                    <span class="sr-only">open conflicts, review them</span>
                  </a>
                } @else {
                  <span class="text-ink-subtle">0</span>
                }
              </td>
              <td><app-compliance-level-badge [level]="property.stats.complianceLevel" /></td>
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class PropertyTable {
  readonly properties = input.required<readonly Property[]>();
  readonly orgId = input.required<string>();
  readonly caption = input('Properties');

  protected readonly unitTypes = UNIT_TYPE_LABELS;
  protected readonly country = countryName;
}
