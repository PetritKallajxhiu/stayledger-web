import { Component, input } from '@angular/core';

/**
 * Surface for one block of content. With `heading`, renders a header with
 * an optional `[cardActions]` slot. Use `padding="none"` around tables and
 * lists that bring their own spacing; add a `[cardFooter]` element for
 * actions at the bottom.
 *
 * ```html
 * <app-card heading="Calendar connections" description="Feeds we read from each platform.">
 *   <button cardActions appButton size="sm">Add connection</button>
 *   ...
 * </app-card>
 * ```
 */
@Component({
  selector: 'app-card',
  host: { class: 'ui-card' },
  template: `
    @if (heading(); as title) {
      <header
        class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-4"
      >
        <div class="min-w-0">
          @if (level() === 3) {
            <h3 class="text-sm font-semibold text-ink">{{ title }}</h3>
          } @else {
            <h2 class="text-sm font-semibold text-ink">{{ title }}</h2>
          }
          @if (description(); as text) {
            <p class="mt-0.5 text-caption text-ink-subtle">{{ text }}</p>
          }
        </div>
        <div class="flex shrink-0 items-center gap-2"><ng-content select="[cardActions]" /></div>
      </header>
    }
    <div [class.p-5]="padding() === 'md'"><ng-content /></div>
    <ng-content select="[cardFooter]" />
  `,
})
export class Card {
  readonly heading = input<string | null>(null);
  readonly description = input<string | null>(null);
  readonly level = input<2 | 3>(2);
  readonly padding = input<'md' | 'none'>('md');
}
