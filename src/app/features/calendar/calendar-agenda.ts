import { Component, computed, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import type { CalendarProperty, IsoDate, Reservation } from '@stayledger/contracts';
import { entryName } from '../../shared/reservations/reservation-labels';
import { ChannelBadge } from '../../ui/channel-badge';
import { formatDate, formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { type AgendaGroup, formatDayHeading } from './calendar-layout';

interface AgendaItem {
  entry: Reservation;
  name: string;
  propertyName: string;
  propertyColor: string;
  range: string;
  nights: string;
}

/**
 * List view of the window for small screens: stays already under way, then
 * entries grouped by check-in day. Each entry opens the same details as a
 * timeline bar.
 */
@Component({
  selector: 'app-calendar-agenda',
  imports: [ChannelBadge, NgIcon],
  host: { class: 'block' },
  template: `
    @for (group of sections(); track group.key) {
      <section [attr.aria-labelledby]="group.key" class="border-b border-line last:border-b-0">
        <h3
          [id]="group.key"
          class="flex items-center gap-2 bg-surface-muted px-4 py-2 text-caption font-semibold text-ink"
        >
          {{ group.heading }}
          @if (group.isToday) {
            <span
              class="rounded-full bg-brand-600 px-1.5 py-0.5 text-xs font-medium text-ink-inverse"
              >Today</span
            >
          }
        </h3>
        <ul role="list" class="divide-y divide-line">
          @for (item of group.items; track item.entry.id) {
            <li>
              <button
                type="button"
                class="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted"
                (click)="selected.emit(item.entry)"
              >
                <span
                  class="mt-1.5 size-2 shrink-0 rounded-full"
                  [style.background-color]="item.propertyColor"
                  aria-hidden="true"
                ></span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span class="truncate text-sm font-medium text-ink">{{ item.name }}</span>
                    <span class="shrink-0 text-caption text-ink-muted tabular-nums">{{
                      item.range
                    }}</span>
                  </span>
                  <span
                    class="mt-0.5 flex flex-wrap items-center gap-x-2 text-caption text-ink-subtle"
                  >
                    <span class="truncate">{{ item.propertyName }}</span>
                    <span aria-hidden="true">·</span>
                    <app-channel-badge [channel]="item.entry.channel" nullLabel="Manual block" />
                    <span aria-hidden="true">·</span>
                    <span>{{ item.nights }}</span>
                    @if (item.entry.status === 'tentative') {
                      <span aria-hidden="true">·</span><span>Tentative</span>
                    }
                  </span>
                  @if (item.entry.openConflictIds.length) {
                    <span
                      class="mt-1 flex items-center gap-1 text-caption font-medium text-danger-700"
                    >
                      <ng-icon name="lucideTriangleAlert" aria-hidden="true" />
                      {{
                        item.entry.openConflictIds.length === 1
                          ? '1 conflict'
                          : item.entry.openConflictIds.length + ' conflicts'
                      }}
                    </span>
                  }
                </span>
              </button>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class CalendarAgenda {
  readonly groups = input.required<readonly AgendaGroup[]>();
  readonly properties = input.required<readonly CalendarProperty[]>();
  readonly start = input.required<IsoDate>();
  readonly today = input.required<IsoDate>();
  readonly selected = output<Reservation>();

  protected readonly sections = computed(() => {
    const properties = new Map(this.properties().map((p) => [p.id, p]));
    return this.groups().map((group, index) => ({
      key: `agenda-${index}-${group.date ?? 'ongoing'}`,
      heading: group.date
        ? formatDayHeading(group.date)
        : `Under way on ${formatDate(this.start())}`,
      isToday: group.date === this.today(),
      items: group.entries.map((entry): AgendaItem => {
        const property = properties.get(entry.propertyId);
        return {
          entry,
          name: entryName(entry),
          propertyName: property?.nickname || property?.name || 'Unknown property',
          propertyColor: property?.color ?? 'var(--color-line-control)',
          range: formatDateRange(entry.checkIn, entry.checkOut),
          nights: formatNights(entry.nights),
        };
      }),
    }));
  });
}
