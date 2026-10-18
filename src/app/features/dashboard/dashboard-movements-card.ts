import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { IsoDate, Property, Reservation } from '@stayledger/contracts';
import { propertyShortName } from '../../shared/properties/property-directory';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { ChannelBadge } from '../../ui/channel-badge';
import { formatNights } from '../../ui/format/numbers';
import { uniqueId } from '../../ui/id';
import { relativeDayLabel } from './dashboard-format';

/** Most items per list; the calendar holds the rest. */
const LIMIT = 6;

interface Movement {
  reservation: Reservation;
  day: string;
  guest: string | null;
  propertyName: string;
  propertyColor: string | null;
  nights: string;
}

/** Guests arriving and leaving today and over the next 7 days. */
@Component({
  selector: 'app-dashboard-movements-card',
  imports: [Button, Card, ChannelBadge, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card heading="Arrivals and departures" description="Today and the next 7 days.">
      <a cardActions appButton variant="link" size="sm" [routerLink]="['/app', orgId(), 'calendar']"
        >Open calendar</a
      >
      <div class="grid gap-6 md:grid-cols-2">
        @for (list of lists(); track list.id) {
          <section [attr.aria-labelledby]="list.id">
            <h3 [id]="list.id" class="mb-2 text-caption font-semibold text-ink-muted">
              {{ list.title }}
              <span class="font-normal text-ink-subtle tabular-nums">({{ list.total }})</span>
            </h3>
            @if (list.items.length) {
              <ul class="-mx-2">
                @for (item of list.items; track item.reservation.id) {
                  <li>
                    <a
                      class="flex items-start gap-3 rounded-control px-2 py-2 transition-colors hover:bg-surface-muted"
                      [routerLink]="['/app', orgId(), 'reservations', item.reservation.id]"
                    >
                      <span class="w-[4.75rem] shrink-0 text-caption font-medium text-ink">{{
                        item.day
                      }}</span>
                      <span class="min-w-0 flex-1">
                        <span
                          class="block truncate text-sm font-medium"
                          [class.text-ink]="item.guest"
                          [class.text-ink-subtle]="!item.guest"
                          >{{ item.guest ?? 'Guest name unknown' }}</span
                        >
                        <span
                          class="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-caption text-ink-subtle"
                        >
                          <span
                            class="size-1.5 shrink-0 rounded-full bg-line-control"
                            [style.background-color]="item.propertyColor"
                            aria-hidden="true"
                          ></span>
                          <span class="truncate">{{ item.propertyName }}</span>
                          <span aria-hidden="true">·</span>
                          <app-channel-badge [channel]="item.reservation.channel" />
                          <span aria-hidden="true">·</span>
                          <span>{{ item.nights }}</span>
                        </span>
                      </span>
                    </a>
                  </li>
                }
              </ul>
              @if (list.total > list.items.length) {
                <p class="mt-1 text-caption text-ink-subtle">
                  And {{ list.total - list.items.length }} more in the calendar.
                </p>
              }
            } @else {
              <p class="text-sm text-ink-subtle">{{ list.empty }}</p>
            }
          </section>
        }
      </div>
    </app-card>
  `,
})
export class DashboardMovementsCard {
  readonly orgId = input.required<string>();
  readonly today = input.required<IsoDate>();
  readonly arrivals = input.required<readonly Reservation[]>();
  readonly departures = input.required<readonly Reservation[]>();
  readonly properties = input.required<ReadonlyMap<string, Property>>();

  private readonly ids = { arrivals: uniqueId('arrivals'), departures: uniqueId('departures') };

  protected readonly lists = computed(() => [
    {
      id: this.ids.arrivals,
      title: 'Arrivals',
      empty: 'No arrivals in the next 7 days.',
      total: this.arrivals().length,
      items: this.toMovements(this.arrivals(), 'checkIn'),
    },
    {
      id: this.ids.departures,
      title: 'Departures',
      empty: 'No departures in the next 7 days.',
      total: this.departures().length,
      items: this.toMovements(this.departures(), 'checkOut'),
    },
  ]);

  private toMovements(
    reservations: readonly Reservation[],
    day: 'checkIn' | 'checkOut',
  ): Movement[] {
    const properties = this.properties();
    return [...reservations]
      .sort((a, b) => a[day].localeCompare(b[day]) || a.id.localeCompare(b.id))
      .slice(0, LIMIT)
      .map((reservation) => {
        const property = properties.get(reservation.propertyId);
        return {
          reservation,
          day: relativeDayLabel(reservation[day], this.today()),
          guest: reservation.guestName?.trim() || null,
          propertyName: property ? propertyShortName(property) : 'Property',
          propertyColor: property?.color ?? null,
          nights: formatNights(reservation.nights),
        };
      });
  }
}
