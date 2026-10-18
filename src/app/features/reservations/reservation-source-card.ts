import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { channelName, type Reservation, type ReservationKind } from '@stayledger/contracts';
import { canReclassify } from '../../shared/reservations/reservation-labels';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { ChannelBadge } from '../../ui/channel-badge';
import { formatDateTime } from '../../ui/format/dates';

/**
 * Where the entry comes from and what that means for editing it. Imported
 * entries from date-only platforms also offer the booking/closure choice.
 */
@Component({
  selector: 'app-reservation-source-card',
  imports: [Button, Card, ChannelBadge, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card heading="Source">
      @switch (reservation().source) {
        @case ('ical') {
          <p class="flex flex-wrap items-center gap-1.5 text-sm font-medium text-ink">
            Imported from
            <app-channel-badge [channel]="reservation().channel" nullLabel="a calendar feed" />
          </p>
          <p class="mt-1.5 text-sm text-ink-muted">
            Read from this property's {{ platform() }} calendar feed. Dates and status follow the
            feed, so change them on {{ platform() }} and the next sync updates them here. If the
            stay leaves the feed, it is marked cancelled after two successful syncs in a row.
          </p>
          @if (reservation().feedSummary) {
            <p class="mt-3 text-caption text-ink-subtle">
              Title in the feed: <span class="text-ink">“{{ reservation().feedSummary }}”</span>
            </p>
          }
          <a
            class="mt-3 inline-block"
            appButton
            variant="link"
            size="sm"
            [routerLink]="['/app', orgId(), 'properties', reservation().propertyId, 'calendars']"
            >View calendar connections</a
          >
        }
        @case ('demo') {
          <p class="text-sm font-medium text-ink">Demo data</p>
          <p class="mt-1.5 text-sm text-ink-muted">
            A generated sample stay, imported like a platform calendar. It is removed together with
            the rest of the demo data.
          </p>
        }
        @case ('manual') {
          <p class="text-sm font-medium text-ink">Entered manually</p>
          <p class="mt-1.5 text-sm text-ink-muted">
            Added by your team on {{ createdOn() }}. Manual entries count in conflict checks and
            night caps, and are published in your export feeds.
          </p>
        }
      }

      @if (reclassifiable()) {
        <div class="mt-4 border-t border-line pt-4">
          <h3 class="text-sm font-semibold text-ink">Booking or closure?</h3>
          <p class="mt-1 text-caption text-ink-muted">
            {{ platform() }}’s calendar feed only shows unavailable dates, so it cannot tell a
            booking from dates you closed. This entry counts as
            <strong class="font-medium text-ink">{{
              reservation().kind === 'block' ? 'a closure' : 'a booking'
            }}</strong
            >.
            @if (reservation().classifiedByMember) {
              Your team chose this; syncs keep the choice.
            }
          </p>
          @if (canEdit()) {
            <button
              type="button"
              appButton
              size="sm"
              class="mt-3"
              [loading]="busy()"
              (click)="reclassify.emit(reservation().kind === 'block' ? 'reservation' : 'block')"
            >
              {{ reservation().kind === 'block' ? 'Mark as a booking' : 'Mark as a closure' }}
            </button>
          }
        </div>
      }
    </app-card>
  `,
})
export class ReservationSourceCard {
  readonly orgId = input.required<string>();
  readonly reservation = input.required<Reservation>();
  readonly canEdit = input(false);
  readonly busy = input(false);
  /** Time zone for the creation time; the property's, when known. */
  readonly timeZone = input<string | undefined>(undefined);
  readonly reclassify = output<ReservationKind>();

  protected readonly platform = computed(() => {
    const channel = this.reservation().channel;
    return channel ? channelName(channel) : 'platform';
  });
  protected readonly reclassifiable = computed(
    () => canReclassify(this.reservation()) && this.reservation().status !== 'cancelled',
  );
  protected readonly createdOn = computed(() =>
    formatDateTime(this.reservation().createdAt, this.timeZone()),
  );
}
