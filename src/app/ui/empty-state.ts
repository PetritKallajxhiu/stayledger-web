import { Component, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import type { AppIcon } from './icons';

/**
 * What to show when a list or page has nothing yet: say why it is empty and
 * offer the next step in the actions slot. Use `[level]="3"` inside a card
 * whose header is already an h2.
 *
 * ```html
 * <app-empty-state icon="lucideHouse" heading="No properties yet"
 *   description="Add a home, then connect each platform's calendar link.">
 *   <a appButton variant="primary" routerLink="new">Add property</a>
 * </app-empty-state>
 * ```
 */
@Component({
  selector: 'app-empty-state',
  imports: [NgIcon],
  host: { class: 'flex flex-col items-center px-6 py-12 text-center' },
  template: `
    <span
      class="mb-4 flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-700"
      aria-hidden="true"
    >
      <ng-icon [name]="icon()" size="1.25rem" />
    </span>
    @if (level() === 3) {
      <h3 class="text-base font-semibold text-ink">{{ heading() }}</h3>
    } @else {
      <h2 class="text-base font-semibold text-ink">{{ heading() }}</h2>
    }
    @if (description(); as text) {
      <p class="mt-1 max-w-sm text-sm text-ink-muted text-pretty">{{ text }}</p>
    }
    <div class="mt-5 flex flex-wrap items-center justify-center gap-2 empty:hidden">
      <ng-content />
    </div>
  `,
})
export class EmptyState {
  readonly icon = input<AppIcon>('lucideInbox');
  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
  /** Heading level: 2 on its own in a page, 3 inside a card that already has an h2. */
  readonly level = input<2 | 3>(2);
}
