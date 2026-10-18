import { Component, computed, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import type { AppIcon } from './icons';

export type CalloutTone = 'info' | 'success' | 'warning' | 'danger';

const ICONS: Readonly<Record<CalloutTone, AppIcon>> = {
  info: 'lucideInfo',
  success: 'lucideCircleCheck',
  warning: 'lucideTriangleAlert',
  danger: 'lucideOctagonAlert',
};

/**
 * Inline message that stays on the page until its cause is fixed: a broken
 * feed, a plan limit, a form error from the server. Add `role="alert"` on
 * the element when it appears in response to an action.
 *
 * ```html
 * <app-callout tone="warning" heading="Booking.com may reject this link">
 *   Test the connection after adding it.
 *   <div calloutActions><button appButton size="sm">Test connection</button></div>
 * </app-callout>
 * ```
 */
@Component({
  selector: 'app-callout',
  imports: [NgIcon],
  host: {
    class: 'flex gap-3 rounded-card border p-4 text-sm',
    '[class]': 'toneClass()',
  },
  template: `
    <ng-icon
      [name]="icon()"
      size="1.125rem"
      class="mt-px shrink-0"
      [class]="iconClass()"
      aria-hidden="true"
    />
    <div class="min-w-0 flex-1">
      @if (heading(); as title) {
        <p class="font-medium text-ink">{{ title }}</p>
      }
      <div
        class="text-ink-muted [&_a]:font-medium [&_a]:text-ink [&_a]:underline"
        [class.mt-0.5]="heading()"
      >
        <ng-content />
      </div>
      <div class="mt-3 flex flex-wrap gap-2 empty:hidden">
        <ng-content select="[calloutActions]" />
      </div>
    </div>
  `,
})
export class Callout {
  readonly tone = input<CalloutTone>('info');
  readonly heading = input<string | null>(null);

  protected readonly icon = computed(() => ICONS[this.tone()]);
  protected readonly toneClass = computed(
    () =>
      ({
        info: 'border-info-200 bg-info-50',
        success: 'border-success-200 bg-success-50',
        warning: 'border-warning-200 bg-warning-50',
        danger: 'border-danger-200 bg-danger-50',
      })[this.tone()],
  );
  protected readonly iconClass = computed(
    () =>
      ({
        info: 'text-info-700',
        success: 'text-success-700',
        warning: 'text-warning-700',
        danger: 'text-danger-700',
      })[this.tone()],
  );
}
