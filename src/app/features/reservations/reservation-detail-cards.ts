import { Component, computed, input } from '@angular/core';
import {
  BLOCK_REASON_LABELS,
  type CancellationReason,
  type Reservation,
} from '@stayledger/contracts';
import { ReservationStatusBadge } from '../../shared/reservations/reservation-status-badge';
import { Card } from '../../ui/card';
import { formatDateTime } from '../../ui/format/dates';
import { injectNow } from '../../ui/format/now';
import { CalendarDatePipe, NightsPipe, RelativeTimePipe } from '../../ui/format/pipes';

const CANCELLATION_LABELS: Readonly<Record<CancellationReason, string>> = {
  removed_from_feed: 'It disappeared from the platform calendar.',
  cancelled_in_feed: 'The platform calendar marked it cancelled.',
  manual: 'Cancelled by your team.',
};

/** Dates, nights, status and type of a stay. */
@Component({
  selector: 'app-reservation-stay-card',
  imports: [Card, CalendarDatePipe, NightsPipe, ReservationStatusBadge],
  host: { class: 'block' },
  template: `
    <app-card heading="Stay">
      <dl class="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
        <div>
          <dt class="text-caption text-ink-subtle">Check-in</dt>
          <dd class="mt-0.5 font-medium text-ink tabular-nums">
            {{ reservation().checkIn | calendarDate }}
          </dd>
        </div>
        <div>
          <dt class="text-caption text-ink-subtle">Check-out</dt>
          <dd class="mt-0.5 font-medium text-ink tabular-nums">
            {{ reservation().checkOut | calendarDate }}
          </dd>
        </div>
        <div>
          <dt class="text-caption text-ink-subtle">Nights</dt>
          <dd class="mt-0.5 font-medium text-ink tabular-nums">
            {{ reservation().nights | nights }}
          </dd>
        </div>
        <div>
          <dt class="text-caption text-ink-subtle">Status</dt>
          <dd class="mt-1">
            <app-reservation-status-badge
              [status]="reservation().status"
              [kind]="reservation().kind"
            />
          </dd>
        </div>
        <div class="col-span-2">
          <dt class="text-caption text-ink-subtle">Type</dt>
          <dd class="mt-0.5 text-ink">{{ kindLabel() }}</dd>
        </div>
      </dl>
    </app-card>
  `,
})
export class ReservationStayCard {
  readonly reservation = input.required<Reservation>();

  protected readonly kindLabel = computed(() => {
    const r = this.reservation();
    if (r.kind === 'reservation') return 'Guest reservation';
    return `Blocked dates · ${BLOCK_REASON_LABELS[r.blockReason ?? 'other']}`;
  });
}

/** Guest name, party size, reference and notes. */
@Component({
  selector: 'app-reservation-guest-card',
  imports: [Card],
  host: { class: 'block' },
  template: `
    <app-card [heading]="reservation().kind === 'block' ? 'Details' : 'Guest'">
      <dl class="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
        @if (reservation().kind === 'reservation') {
          <div>
            <dt class="text-caption text-ink-subtle">Name</dt>
            <dd class="mt-0.5 text-ink">
              @if (reservation().guestName) {
                {{ reservation().guestName }}
              } @else {
                <span class="text-ink-subtle">Guest name unknown</span>
              }
            </dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">Guests</dt>
            <dd class="mt-0.5 text-ink tabular-nums">
              {{ reservation().guestCount ?? '—' }}
            </dd>
          </div>
        }
        <div>
          <dt class="text-caption text-ink-subtle">Reference</dt>
          <dd class="mt-0.5 text-ink">
            @if (reservation().externalRef) {
              <span class="ui-mono break-all">{{ reservation().externalRef }}</span>
            } @else {
              <span class="text-ink-subtle">None</span>
            }
          </dd>
        </div>
        <div class="sm:col-span-3">
          <dt class="text-caption text-ink-subtle">Notes</dt>
          <dd class="mt-0.5 whitespace-pre-line break-words text-ink">
            @if (reservation().notes) {
              {{ reservation().notes }}
            } @else {
              <span class="text-ink-subtle">No notes yet.</span>
            }
          </dd>
        </div>
      </dl>
    </app-card>
  `,
})
export class ReservationGuestCard {
  readonly reservation = input.required<Reservation>();
}

/** When the entry was created, seen in its feed, changed and cancelled. */
@Component({
  selector: 'app-reservation-timeline-card',
  imports: [Card, RelativeTimePipe],
  host: { class: 'block' },
  template: `
    <app-card heading="Timeline">
      <ol class="space-y-4 text-sm">
        @for (event of events(); track event.label) {
          <li class="flex gap-3">
            <span
              class="mt-1.5 size-2 shrink-0 rounded-full"
              [class.bg-line-control]="!event.highlight"
              [class.bg-danger-600]="event.highlight"
              aria-hidden="true"
            ></span>
            <div class="min-w-0">
              <p class="font-medium text-ink">{{ event.label }}</p>
              <p class="text-caption text-ink-subtle">
                <time [attr.datetime]="event.at" [attr.title]="event.exact">{{
                  event.at | relativeTime: now()
                }}</time>
                · {{ event.exact }}
              </p>
              @if (event.note) {
                <p class="mt-0.5 text-caption text-ink-muted">{{ event.note }}</p>
              }
            </div>
          </li>
        }
      </ol>
    </app-card>
  `,
})
export class ReservationTimelineCard {
  readonly reservation = input.required<Reservation>();
  /** Time zone for exact times; the property's, when known. */
  readonly timeZone = input<string | undefined>(undefined);

  protected readonly now = injectNow();

  protected readonly events = computed(() => {
    const r = this.reservation();
    const zone = this.timeZone();
    const event = (label: string, at: string, note: string | null = null, highlight = false) => ({
      label,
      at,
      exact: formatDateTime(at, zone),
      note,
      highlight,
    });
    const events = [];
    if (r.source === 'manual') events.push(event('Entered manually', r.createdAt));
    else if (r.firstSeenAt) events.push(event('First seen in the calendar feed', r.firstSeenAt));
    else events.push(event('Added', r.createdAt));
    if (r.source !== 'manual' && r.lastSeenAt && !r.cancelledAt) {
      events.push(
        event(
          'Last seen in the calendar feed',
          r.lastSeenAt,
          'Each successful sync confirms the stay is still on the platform.',
        ),
      );
    }
    // Imported entries change with every sync, so only edits to manual entries are shown.
    if (r.source === 'manual' && r.updatedAt !== r.createdAt && !r.cancelledAt)
      events.push(event('Last changed', r.updatedAt));
    if (r.cancelledAt) {
      events.push(
        event(
          'Cancelled',
          r.cancelledAt,
          r.cancellationReason ? CANCELLATION_LABELS[r.cancellationReason] : null,
          true,
        ),
      );
    }
    return events;
  });
}
