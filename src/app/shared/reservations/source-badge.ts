import { Component, computed, input } from '@angular/core';
import { channelName, type Reservation } from '@stayledger/contracts';
import { Badge } from '../../ui/badge';
import { sourceLabel } from './reservation-labels';

/**
 * Where an entry comes from: "Imported · Airbnb" (read from a platform
 * calendar feed), "Manual" (entered by a member) or "Demo". A platform's copy
 * of dates we published to it reads "Copy · Booking.com" instead: it is not a
 * separate stay and is left out of conflicts and night counts.
 *
 * `<app-source-badge [reservation]="r" />`
 */
@Component({
  selector: 'app-source-badge',
  imports: [Badge],
  host: { class: 'inline-flex' },
  template: `
    @if (isCopy()) {
      <app-badge tone="neutral">
        <span class="sr-only">Source:</span>
        {{ copyLabel() }}
        <span class="sr-only"
          >(a copy of dates we published to this platform, not a separate stay)</span
        >
      </app-badge>
    } @else {
      <app-badge [tone]="reservation().source === 'demo' ? 'brand' : 'neutral'">
        <span class="sr-only">Source:</span>
        {{ label() }}
      </app-badge>
    }
  `,
})
export class SourceBadge {
  readonly reservation = input.required<
    Pick<Reservation, 'source' | 'channel'> & Partial<Pick<Reservation, 'echo'>>
  >();

  protected readonly label = computed(() => sourceLabel(this.reservation()));
  protected readonly isCopy = computed(() => this.reservation().echo === true);
  protected readonly copyLabel = computed(() => {
    const channel = this.reservation().channel;
    return channel ? `Copy · ${channelName(channel)}` : 'Copy';
  });
}
