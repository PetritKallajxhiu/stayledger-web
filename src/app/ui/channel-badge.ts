import { Component, computed, input } from '@angular/core';
import {
  type BookingChannel,
  CHANNEL_CATALOG,
  channelName,
  DIRECT_CHANNEL,
} from '@stayledger/contracts';

/** Colour used for a booking channel in calendars and badges; `null` for manual blocks. */
export function channelColor(channel: BookingChannel | null): string | null {
  if (channel === null) return null;
  return channel === 'direct' ? DIRECT_CHANNEL.color : CHANNEL_CATALOG[channel].color;
}

/**
 * Channel name with its calendar colour: `<app-channel-badge [channel]="r.channel" />`.
 * `null` (manual blocks) renders `nullLabel` with a hollow marker.
 */
@Component({
  selector: 'app-channel-badge',
  host: { class: 'inline-flex items-center gap-1.5 whitespace-nowrap' },
  template: `
    <span
      class="size-2 shrink-0 rounded-[2px]"
      [class.border]="!color()"
      [class.border-ink-subtle]="!color()"
      [style.background-color]="color()"
      aria-hidden="true"
    ></span>
    <span>{{ name() }}</span>
  `,
})
export class ChannelBadge {
  readonly channel = input.required<BookingChannel | null>();
  readonly nullLabel = input('Manual');

  protected readonly color = computed(() => channelColor(this.channel()));
  protected readonly name = computed(() => {
    const channel = this.channel();
    return channel === null ? this.nullLabel() : channelName(channel);
  });
}
