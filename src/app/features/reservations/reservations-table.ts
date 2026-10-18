import { Component, computed, inject, input, output } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDown, lucideArrowUp } from '@ng-icons/lucide';
import type { Property, Reservation } from '@stayledger/contracts';
import { propertyShortName } from '../../shared/properties/property-directory';
import { entryTitle } from '../../shared/reservations/reservation-labels';
import { ReservationStatusBadge } from '../../shared/reservations/reservation-status-badge';
import { SourceBadge } from '../../shared/reservations/source-badge';
import { ChannelBadge } from '../../ui/channel-badge';
import { formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { Table, TableScroll } from '../../ui/table';
import type { CheckInSort } from './reservation-filters';

interface Row {
  reservation: Reservation;
  range: string;
  nights: string;
  propertyName: string;
  propertyColor: string | null;
  summary: string | null;
  conflicts: number;
}

/**
 * Reservation rows. The dates link to the detail page (Enter opens it);
 * clicking anywhere else on a row does the same for pointer users.
 */
@Component({
  selector: 'app-reservations-table',
  imports: [
    ChannelBadge,
    NgIcon,
    ReservationStatusBadge,
    RouterLink,
    SourceBadge,
    Table,
    TableScroll,
  ],
  viewProviders: [provideIcons({ lucideArrowDown, lucideArrowUp })],
  host: { class: 'block', '(click)': 'openRow($event)' },
  template: `
    <app-table-scroll label="Reservations">
      <table appTable stickyFirstColumn>
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col" [attr.aria-sort]="sort() === 'checkIn' ? 'ascending' : 'descending'">
              <button
                type="button"
                class="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 font-medium hover:text-ink"
                [attr.title]="
                  sort() === 'checkIn'
                    ? 'Show latest check-in first'
                    : 'Show earliest check-in first'
                "
                (click)="sortChange.emit(sort() === 'checkIn' ? '-checkIn' : 'checkIn')"
              >
                Dates
                <ng-icon
                  [name]="sort() === 'checkIn' ? 'lucideArrowUp' : 'lucideArrowDown'"
                  aria-hidden="true"
                />
              </button>
            </th>
            <th scope="col">Property</th>
            <th scope="col">Platform</th>
            <th scope="col">Guest / summary</th>
            <th scope="col">Source</th>
            <th scope="col">Status</th>
            <th scope="col" class="num">Conflicts</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.reservation.id) {
            <tr class="cursor-pointer" [attr.data-id]="row.reservation.id">
              <th scope="row" class="font-normal">
                <a
                  [routerLink]="[row.reservation.id]"
                  class="rounded-sm font-medium whitespace-nowrap text-ink hover:underline"
                  >{{ row.range }}</a
                >
                <span class="block text-ink-subtle">{{ row.nights }}</span>
              </th>
              <td>
                <span class="flex max-w-48 items-center gap-2">
                  <span
                    class="size-2 shrink-0 rounded-full bg-line-control"
                    [style.background-color]="row.propertyColor"
                    aria-hidden="true"
                  ></span>
                  <span class="truncate">{{ row.propertyName }}</span>
                </span>
              </td>
              <td>
                @if (row.reservation.channel) {
                  <app-channel-badge [channel]="row.reservation.channel" />
                } @else {
                  <span class="text-ink-subtle" aria-hidden="true">—</span
                  ><span class="sr-only">None</span>
                }
              </td>
              <td class="max-w-64">
                @if (row.summary) {
                  <span class="line-clamp-2">{{ row.summary }}</span>
                } @else {
                  <span class="text-ink-subtle" aria-hidden="true">—</span
                  ><span class="sr-only">Unknown</span>
                }
              </td>
              <td><app-source-badge [reservation]="row.reservation" /></td>
              <td>
                <app-reservation-status-badge
                  [status]="row.reservation.status"
                  [kind]="row.reservation.kind"
                />
              </td>
              <td class="num">
                @if (row.conflicts) {
                  <a
                    [routerLink]="[row.reservation.id]"
                    fragment="conflicts"
                    class="inline-flex items-center gap-1 rounded-sm font-semibold text-danger-700 hover:underline"
                  >
                    <ng-icon name="lucideTriangleAlert" aria-hidden="true" />
                    {{ row.conflicts }}
                    <span class="sr-only">{{
                      row.conflicts === 1 ? 'conflict' : 'conflicts'
                    }}</span>
                  </a>
                } @else {
                  <span class="text-ink-subtle" aria-hidden="true">—</span
                  ><span class="sr-only">None</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </app-table-scroll>
  `,
})
export class ReservationsTable {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly reservations = input.required<readonly Reservation[]>();
  readonly properties = input.required<ReadonlyMap<string, Property>>();
  readonly sort = input.required<CheckInSort>();
  readonly caption = input('Reservations');
  readonly sortChange = output<CheckInSort>();

  protected readonly rows = computed(() =>
    this.reservations().map((reservation): Row => {
      const property = this.properties().get(reservation.propertyId);
      return {
        reservation,
        range: formatDateRange(reservation.checkIn, reservation.checkOut),
        nights: formatNights(reservation.nights),
        propertyName: property ? propertyShortName(property) : 'Unknown property',
        propertyColor: property?.color ?? null,
        summary:
          reservation.kind === 'block'
            ? entryTitle(reservation)
            : reservation.guestName?.trim() || reservation.feedSummary?.trim() || null,
        conflicts: reservation.openConflictIds.length,
      };
    }),
  );

  /** Pointer users can click anywhere on a row; links and buttons keep their own behaviour. */
  protected openRow(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('a, button')) return;
    // Selecting text in a row is not a request to open it.
    if (target.ownerDocument.getSelection()?.toString()) return;
    const id = target.closest('tr[data-id]')?.getAttribute('data-id');
    if (id) void this.router.navigate([id], { relativeTo: this.route });
  }
}
