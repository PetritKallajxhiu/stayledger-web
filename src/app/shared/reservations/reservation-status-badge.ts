import { Component, computed, input } from '@angular/core';
import type { ReservationKind, ReservationStatus } from '@stayledger/contracts';
import { Badge, type Tone } from '../../ui/badge';

export interface ReservationStatusMeta {
  label: string;
  tone: Tone;
}

/** Label and tone for an entry's status; blocks read as "Blocked" rather than "Confirmed". */
export function reservationStatusMeta(
  status: ReservationStatus,
  kind: ReservationKind,
): ReservationStatusMeta {
  switch (status) {
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' };
    case 'tentative':
      return { label: kind === 'block' ? 'Tentative hold' : 'Tentative', tone: 'info' };
    case 'confirmed':
      return kind === 'block'
        ? { label: 'Blocked', tone: 'neutral' }
        : { label: 'Confirmed', tone: 'success' };
  }
}

/**
 * Status of a reservation or block:
 * `<app-reservation-status-badge [status]="r.status" [kind]="r.kind" />`.
 */
@Component({
  selector: 'app-reservation-status-badge',
  imports: [Badge],
  host: { class: 'inline-flex' },
  template: `<app-badge [tone]="meta().tone" dot>{{ meta().label }}</app-badge>`,
})
export class ReservationStatusBadge {
  readonly status = input.required<ReservationStatus>();
  readonly kind = input.required<ReservationKind>();

  protected readonly meta = computed(() => reservationStatusMeta(this.status(), this.kind()));
}
