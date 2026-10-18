import { booleanAttribute, Component, computed, input } from '@angular/core';
import { type ConnectionHealth, STALE_AFTER_MINUTES } from '@stayledger/contracts';
import { Badge, type Tone } from './badge';

export interface HealthMeta {
  label: string;
  tone: Tone;
  description: string;
}

/** Plain-language label, tone and explanation for each calendar connection state. */
export const HEALTH_META: Readonly<Record<ConnectionHealth, HealthMeta>> = {
  pending: { label: 'Pending', tone: 'neutral', description: 'Waiting for the first sync.' },
  healthy: { label: 'Healthy', tone: 'success', description: 'The last sync succeeded.' },
  stale: {
    label: 'Stale',
    tone: 'warning',
    description: `No successful sync for more than ${STALE_AFTER_MINUTES / 60} hours.`,
  },
  failing: { label: 'Failing', tone: 'danger', description: 'The last sync failed.' },
  suspicious: {
    label: 'Needs review',
    tone: 'warning',
    description: 'The feed suddenly lost most of its future stays, so cancellations are on hold.',
  },
  paused: { label: 'Paused', tone: 'neutral', description: 'Syncing is paused for this calendar.' },
};

/**
 * Sync status of a calendar connection. The explanation is part of the
 * badge's accessible text; add `showDescription` where there is room (detail
 * pages, tables with a status column) so sighted keyboard and touch users
 * see it too. The `title` tooltip is only a convenience for mouse users.
 *
 * ```html
 * <app-health-badge [health]="connection.health" />
 * <app-health-badge [health]="connection.health" showDescription />
 * ```
 */
@Component({
  selector: 'app-health-badge',
  imports: [Badge],
  host: { class: 'inline-flex flex-wrap items-center gap-x-2 gap-y-1' },
  template: `
    <app-badge
      [tone]="meta().tone"
      dot
      [attr.title]="showDescription() ? null : meta().description"
    >
      <span class="sr-only">Sync status:</span>
      {{ meta().label }}
      @if (!showDescription()) {
        <span class="sr-only">. {{ meta().description }}</span>
      }
    </app-badge>
    @if (showDescription()) {
      <span class="text-caption text-ink-subtle">{{ meta().description }}</span>
    }
  `,
})
export class HealthBadge {
  readonly health = input.required<ConnectionHealth>();
  /** Show the plain-language explanation next to the badge. */
  readonly showDescription = input(false, { transform: booleanAttribute });
  protected readonly meta = computed(() => HEALTH_META[this.health()]);
}
