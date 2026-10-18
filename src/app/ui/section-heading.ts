import { Component, input } from '@angular/core';

/**
 * Heading for a group of cards or a form section, with an actions slot.
 *
 * ```html
 * <app-section-heading heading="Export feeds" description="Paste these links into each platform.">
 *   <button appButton size="sm">New export feed</button>
 * </app-section-heading>
 * ```
 */
@Component({
  selector: 'app-section-heading',
  host: { class: 'mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2' },
  template: `
    <div class="min-w-0">
      @if (level() === 3) {
        <h3 class="text-sm font-semibold text-ink">{{ heading() }}</h3>
      } @else {
        <h2 class="text-base font-semibold text-ink">{{ heading() }}</h2>
      }
      @if (description(); as text) {
        <p class="mt-0.5 text-caption text-ink-subtle">{{ text }}</p>
      }
    </div>
    <div class="flex items-center gap-2"><ng-content /></div>
  `,
})
export class SectionHeading {
  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
  readonly level = input<2 | 3>(2);
}
