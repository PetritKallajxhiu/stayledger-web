import { Component, input } from '@angular/core';

/**
 * Indeterminate progress for short waits. With `label`, the label is
 * announced to screen readers; without it the spinner is decorative. The
 * status region is always mounted (empty without a label), so a label that
 * appears later is still announced. Prefer Skeleton for content that has a
 * known shape.
 */
@Component({
  selector: 'app-spinner',
  host: { class: 'inline-flex items-center' },
  styles: `
    .ring {
      display: block;
      border-radius: 9999px;
      border: 2px solid var(--color-line);
      border-top-color: var(--color-brand-600);
      animation: ui-spin 700ms linear infinite;
    }
  `,
  template: `
    <span class="ring" [class]="size() === 'sm' ? 'size-4' : 'size-6'" aria-hidden="true"></span>
    <span class="sr-only" role="status">{{ label() }}</span>
  `,
})
export class Spinner {
  readonly size = input<'sm' | 'md'>('md');
  readonly label = input<string | null>(null);
}
