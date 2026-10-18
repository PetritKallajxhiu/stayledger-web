import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SyncRun } from '@stayledger/contracts';
import { ChannelBadge } from '../../../ui/channel-badge';
import { injectNow } from '../../../ui/format/now';
import { CountPipe, DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { Table, TableScroll } from '../../../ui/table';
import { SyncRunStatusBadge } from './sync-run-status-badge';
import { formatDuration, SYNC_TRIGGER_LABELS, syncErrorText } from './sync-run-text';

/** Property shown next to a run, with the link to its calendars tab. */
export interface SyncRunProperty {
  name: string;
  link: readonly unknown[];
}

/**
 * Sync runs as a table: when, what triggered them, the outcome, how long the
 * platform took and what changed. With `properties`, adds property and
 * platform columns (organization-wide history).
 */
@Component({
  selector: 'app-sync-run-table',
  imports: [
    ChannelBadge,
    CountPipe,
    DateTimePipe,
    RelativeTimePipe,
    RouterLink,
    SyncRunStatusBadge,
    Table,
    TableScroll,
  ],
  template: `
    <app-table-scroll [label]="caption()">
      <table appTable [stickyFirstColumn]="!!properties()">
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">Started</th>
            @if (properties()) {
              <th scope="col">Property</th>
              <th scope="col">Platform</th>
            }
            <th scope="col">Trigger</th>
            <th scope="col">Result</th>
            <th scope="col" class="num">Duration</th>
            <th scope="col" class="num">HTTP</th>
            <th scope="col" class="num">Added</th>
            <th scope="col" class="num">Updated</th>
            <th scope="col" class="num">Cancelled</th>
            <th scope="col" class="num">Unchanged</th>
            <th scope="col">Error</th>
          </tr>
        </thead>
        <tbody>
          @for (run of runs(); track run.id) {
            <tr>
              <td class="whitespace-nowrap">
                <span class="block text-ink">{{ run.startedAt | dateTime }}</span>
                <span class="block text-xs text-ink-subtle">{{
                  run.startedAt | relativeTime: now()
                }}</span>
              </td>
              @if (properties(); as lookup) {
                <td>
                  @if (lookup.get(run.propertyId); as property) {
                    <a [routerLink]="property.link" class="ui-link">{{ property.name }}</a>
                  } @else {
                    <span class="text-ink-subtle">Unknown property</span>
                  }
                </td>
                <td><app-channel-badge [channel]="run.channel" /></td>
              }
              <td class="whitespace-nowrap">{{ triggers[run.trigger] }}</td>
              <td><app-sync-run-status-badge [status]="run.status" /></td>
              <td class="num whitespace-nowrap">{{ duration(run.durationMs) }}</td>
              <td class="num">{{ run.httpStatus ?? '–' }}</td>
              <td class="num">{{ run.stats.added | count }}</td>
              <td class="num">{{ run.stats.updated | count }}</td>
              <td class="num">{{ run.stats.cancelled | count }}</td>
              <td class="num">{{ run.stats.unchanged | count }}</td>
              <td class="min-w-56 text-ink-muted">
                @if (run.error; as error) {
                  {{ errorText(error) }}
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
export class SyncRunTable {
  readonly runs = input.required<readonly SyncRun[]>();
  readonly caption = input('Sync history');
  /** Property lookup by id; adds the property and platform columns. */
  readonly properties = input<ReadonlyMap<string, SyncRunProperty> | null>(null);

  protected readonly now = injectNow();
  protected readonly triggers = SYNC_TRIGGER_LABELS;
  protected readonly duration = formatDuration;
  protected readonly errorText = syncErrorText;
}
