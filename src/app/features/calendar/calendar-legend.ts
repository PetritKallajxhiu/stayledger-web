import { Component, computed, input } from '@angular/core';
import {
  type BookingChannel,
  CHANNEL_KEYS,
  channelName,
  DIRECT_CHANNEL,
} from '@stayledger/contracts';
import { channelColor } from '../../ui/channel-badge';

const CHANNEL_ORDER: readonly BookingChannel[] = [DIRECT_CHANNEL.key, ...CHANNEL_KEYS];

/**
 * Key to the timeline: the colour of each platform present in the view
 * (from the channel catalog), and the patterns for blocked dates,
 * tentative holds and conflicts.
 */
@Component({
  selector: 'app-calendar-legend',
  host: { class: 'block' },
  styles: `
    .swatch {
      display: inline-block;
      width: 1.125rem;
      height: 0.75rem;
      flex-shrink: 0;
      border-radius: 3px;
    }
    .hatch {
      border-left: 3px solid var(--color-line-control);
      background: repeating-linear-gradient(
        135deg,
        var(--color-surface-sunken) 0 3px,
        var(--color-surface) 3px 6px
      );
    }
    .tentative {
      border: 1.5px dashed var(--color-ink-subtle);
      background: var(--color-surface);
    }
    .conflict {
      border: 1.5px solid var(--color-danger-600);
      background: color-mix(in srgb, var(--color-danger-500) 14%, transparent);
    }
  `,
  template: `
    <h2 class="sr-only">Legend</h2>
    <ul class="flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-ink-muted">
      @for (item of channels(); track item.key) {
        <li class="flex items-center gap-1.5">
          <span class="swatch" [style.background-color]="item.color" aria-hidden="true"></span>
          {{ item.name }}
        </li>
      }
      <li class="flex items-center gap-1.5">
        <span class="swatch hatch" aria-hidden="true"></span>Blocked dates (hatched)
      </li>
      <li class="flex items-center gap-1.5">
        <span class="swatch tentative" aria-hidden="true"></span>Tentative (dashed)
      </li>
      <li class="flex items-center gap-1.5">
        <span class="swatch conflict" aria-hidden="true"></span>Conflict (red outline)
      </li>
    </ul>
  `,
})
export class CalendarLegend {
  /** Channels that appear in the current view; the legend lists only these. */
  readonly present = input.required<ReadonlySet<BookingChannel>>();

  protected readonly channels = computed(() =>
    CHANNEL_ORDER.filter((key) => this.present().has(key)).map((key) => ({
      key,
      name: channelName(key),
      color: channelColor(key),
    })),
  );
}
