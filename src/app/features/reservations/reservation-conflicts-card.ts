import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { channelName, MAX_PAGE_SIZE, type Reservation } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { SEVERITY_META } from '../../shared/alerts/alert-severity';
import {
  conflictCounterpart,
  conflictTypeLabel,
  entryName,
} from '../../shared/reservations/reservation-labels';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { Skeleton } from '../../ui/skeleton';

/**
 * Open conflicts involving one reservation: what overlaps it, on which
 * nights, and a link to the other entry. Loads only when the reservation
 * has open conflicts.
 */
@Component({
  selector: 'app-reservation-conflicts-card',
  imports: [Badge, Button, Card, NgIcon, RouterLink, Skeleton],
  host: { class: 'block scroll-mt-20', id: 'conflicts' },
  template: `
    <app-card heading="Conflicts" [padding]="hasConflicts() ? 'none' : 'md'">
      @if (hasConflicts()) {
        <a
          cardActions
          appButton
          variant="link"
          size="sm"
          [routerLink]="['/app', orgId(), 'alerts', 'conflicts']"
          [queryParams]="{ propertyId: reservation().propertyId }"
          >Review in alerts</a
        >
      }
      @if (!hasConflicts()) {
        <p class="flex items-center gap-2 text-sm text-ink-muted">
          <ng-icon name="lucideCircleCheck" class="text-success-700" aria-hidden="true" />
          No open conflicts. Nothing else is booked or blocked on these nights.
        </p>
      } @else if (details.error()) {
        <div class="flex flex-wrap items-center gap-3 px-5 py-4 text-sm text-ink-muted">
          <p>{{ errorMessage() }}</p>
          <button type="button" appButton size="sm" (click)="details.reload()">Try again</button>
        </div>
      } @else if (details.hasValue()) {
        <ul class="divide-y divide-line">
          @for (item of details.value(); track item.id) {
            <li class="space-y-1 px-5 py-4">
              <p class="flex flex-wrap items-center gap-2">
                <app-badge [tone]="severityMeta[item.severity].tone" dot>{{ item.type }}</app-badge>
                <span class="text-sm font-medium text-ink tabular-nums">{{ item.overlap }}</span>
              </p>
              <p class="text-sm text-ink-muted">
                Overlaps
                @if (item.otherId && item.otherFound) {
                  <a
                    class="font-medium text-ink underline decoration-line-strong underline-offset-2 hover:decoration-current"
                    [routerLink]="['/app', orgId(), 'reservations', item.otherId]"
                    >{{ item.other }}</a
                  >
                } @else {
                  {{ item.other }}
                }
                @if (item.otherRange) {
                  <span class="tabular-nums">({{ item.otherRange }})</span>
                }
              </p>
            </li>
          }
        </ul>
      } @else {
        <div class="space-y-3 px-5 py-4" aria-busy="true">
          <span class="sr-only">Loading conflicts…</span>
          <app-skeleton class="h-5 w-48" />
          <app-skeleton class="h-4 w-72 max-w-full" />
        </div>
      }
    </app-card>
  `,
})
export class ReservationConflictsCard {
  private readonly api = inject(ReservationsApi);

  readonly orgId = input.required<string>();
  readonly reservation = input.required<Reservation>();

  protected readonly severityMeta = SEVERITY_META;
  protected readonly hasConflicts = computed(() => this.reservation().openConflictIds.length > 0);

  protected readonly details = resource({
    params: () => {
      const reservation = this.reservation();
      if (!reservation.openConflictIds.length) return undefined;
      return {
        orgId: this.orgId(),
        reservationId: reservation.id,
        propertyId: reservation.propertyId,
        conflictIds: reservation.openConflictIds,
      };
    },
    loader: async ({ params }) => {
      const page = await this.api.conflicts(params.orgId, {
        status: 'open',
        propertyId: params.propertyId,
        pageSize: MAX_PAGE_SIZE,
      });
      const conflicts = page.items.filter((c) => params.conflictIds.includes(c.id));
      return Promise.all(
        conflicts.map(async (conflict) => {
          const counterpart = conflictCounterpart(conflict, params.reservationId);
          const other = await this.api
            .get(params.orgId, counterpart.id)
            .catch((): Reservation | null => null);
          const fallback = counterpart.channel
            ? `a ${channelName(counterpart.channel)} entry`
            : 'a manual entry';
          return {
            id: conflict.id,
            severity: conflict.severity,
            type: conflictTypeLabel(conflict.type),
            overlap: `${formatDateRange(conflict.overlapStart, conflict.overlapEnd)} · ${formatNights(conflict.nights)}`,
            otherId: counterpart.id,
            otherFound: other !== null,
            other: other ? entryName(other) : fallback,
            otherRange: other ? formatDateRange(other.checkIn, other.checkOut) : null,
          };
        }),
      );
    },
  });

  protected readonly errorMessage = computed(() => {
    const error = this.details.error();
    return error ? toApiError(error).message : '';
  });
}
