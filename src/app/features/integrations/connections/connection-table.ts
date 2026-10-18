import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type ChannelConnection, type Property, SYNC_ERROR_HELP } from '@stayledger/contracts';
import { ChannelBadge } from '../../../ui/channel-badge';
import { injectNow } from '../../../ui/format/now';
import { CountPipe, DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { HealthBadge } from '../../../ui/health-badge';
import { Table, TableScroll } from '../../../ui/table';

export interface ConnectionRow {
  connection: ChannelConnection;
  property: Property | null;
}

/** Calendar connections across properties, linking each to its property's Calendars tab. */
@Component({
  selector: 'app-connection-table',
  imports: [
    ChannelBadge,
    CountPipe,
    DateTimePipe,
    HealthBadge,
    RelativeTimePipe,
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
            <th scope="col">Platform</th>
            <th scope="col">Health</th>
            <th scope="col">Last success</th>
            <th scope="col">Next sync</th>
            <th scope="col" class="num">Entries</th>
            <th scope="col">Problem</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.connection.id) {
            @let c = row.connection;
            <tr>
              <th scope="row" class="min-w-44 font-normal">
                <a
                  [routerLink]="['/app', orgId(), 'properties', c.propertyId, 'calendars']"
                  class="font-medium text-ink hover:underline"
                >
                  {{ row.property?.name ?? 'Unknown property' }}
                  <span class="sr-only">, open its calendars</span>
                </a>
                @if (row.property?.status === 'archived') {
                  <span class="block text-xs text-ink-subtle">Archived</span>
                }
              </th>
              <td>
                <app-channel-badge [channel]="c.channel" />
                @if (c.label) {
                  <span class="block text-xs text-ink-subtle">{{ c.label }}</span>
                }
              </td>
              <td><app-health-badge [health]="c.health" /></td>
              <td class="whitespace-nowrap">
                @if (c.lastSuccessAt; as at) {
                  <span [attr.title]="at | dateTime">{{ at | relativeTime: now() }}</span>
                } @else {
                  <span class="text-ink-subtle">Never</span>
                }
              </td>
              <td class="whitespace-nowrap">
                @if (c.paused) {
                  <span class="text-ink-subtle">Paused</span>
                } @else if (c.nextSyncAt; as at) {
                  <span [attr.title]="at | dateTime">{{ at | relativeTime: now() }}</span>
                } @else {
                  <span class="text-ink-subtle">–</span>
                }
              </td>
              <td class="num">{{ c.eventCount | count }}</td>
              <td class="min-w-64 text-ink-muted">
                @if (c.lastError; as error) {
                  {{ help[error.code] }}
                  @if (error.httpStatus) {
                    <span class="text-ink-subtle">(HTTP {{ error.httpStatus }})</span>
                  }
                } @else {
                  <span class="sr-only">None</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class ConnectionTable {
  readonly rows = input.required<readonly ConnectionRow[]>();
  readonly orgId = input.required<string>();
  readonly caption = input('Calendar connections');

  protected readonly now = injectNow();
  protected readonly help = SYNC_ERROR_HELP;
}
