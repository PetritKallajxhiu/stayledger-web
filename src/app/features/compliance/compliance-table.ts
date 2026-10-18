import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type ComplianceStatus, JURISDICTIONS } from '@stayledger/contracts';
import { ComplianceLevelBadge } from '../../shared/properties/compliance-level-badge';
import { registrationState } from '../../shared/properties/registration-state';
import { Badge } from '../../ui/badge';
import { CountPipe } from '../../ui/format/pipes';
import { ProgressMeter } from '../../ui/progress-meter';
import { Table, TableScroll } from '../../ui/table';
import { enforcementState } from './compliance-overview-model';

/** Tracked properties against their night caps for one year. */
@Component({
  selector: 'app-compliance-table',
  imports: [Badge, ComplianceLevelBadge, CountPipe, ProgressMeter, RouterLink, Table, TableScroll],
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
            <th scope="col">Rule</th>
            <th scope="col" class="num">Cap</th>
            <th scope="col" class="min-w-44">Nights</th>
            <th scope="col" class="num">Remaining</th>
            <th scope="col">Status</th>
            <th scope="col">Registration</th>
            <th scope="col">Hub link block</th>
          </tr>
        </thead>
        <tbody>
          @for (status of statuses(); track status.propertyId) {
            @let registration = registrationOf(status);
            @let enforcement = enforcementOf(status);
            <tr>
              <th scope="row" class="min-w-40 font-normal">
                <a
                  [routerLink]="['/app', orgId(), 'properties', status.propertyId, 'compliance']"
                  class="font-medium text-ink hover:underline"
                  >{{ status.propertyName }}</a
                >
              </th>
              <td class="min-w-40">{{ ruleName(status) }}</td>
              <td class="num">
                @if (status.cap !== null) {
                  {{ status.cap | count }}
                } @else {
                  <span class="text-ink-subtle">No cap</span>
                }
              </td>
              <td>
                @if (status.cap !== null) {
                  <app-progress-meter
                    compact
                    [label]="status.propertyName + ', nights in ' + status.year"
                    [value]="status.totalNights"
                    [max]="status.cap"
                    unit="nights"
                  />
                } @else {
                  <span class="tabular-nums">{{ status.totalNights | count }}</span>
                }
              </td>
              <td class="num">
                @if (status.remainingNights === null) {
                  <span class="text-ink-subtle">–</span>
                } @else if (status.remainingNights < 0) {
                  <span class="font-semibold text-danger-700"
                    >{{ -status.remainingNights | count }} over</span
                  >
                } @else {
                  {{ status.remainingNights | count }}
                }
              </td>
              <td><app-compliance-level-badge [level]="status.level" /></td>
              <td>
                <app-badge [tone]="registration.tone" dot>{{ registration.label }}</app-badge>
              </td>
              <td>
                <app-badge [tone]="enforcement.tone">{{ enforcement.label }}</app-badge>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class ComplianceTable {
  readonly statuses = input.required<readonly ComplianceStatus[]>();
  readonly orgId = input.required<string>();
  readonly caption = input('Night caps by property');

  protected readonly registrationOf = (status: ComplianceStatus) =>
    registrationState(status.registration);
  protected readonly enforcementOf = enforcementState;

  protected ruleName(status: ComplianceStatus): string {
    const code = status.settings.jurisdiction;
    return code ? JURISDICTIONS[code].name : 'Not tracked';
  }
}
