import { Component, computed, input } from '@angular/core';
import { formatNumber } from './format/numbers';

/**
 * A single figure with its label, for dashboards:
 * `<app-stat label="Open alerts" [value]="summary.alerts.critical" hint="Critical" />`.
 */
@Component({
  selector: 'app-stat',
  host: { class: 'ui-card block px-5 py-4' },
  template: `
    <p class="text-caption font-medium text-ink-muted">{{ label() }}</p>
    <p class="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums">{{ display() }}</p>
    @if (hint(); as text) {
      <p class="mt-0.5 text-caption text-ink-subtle">{{ text }}</p>
    }
  `,
})
export class Stat {
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  readonly hint = input<string | null>(null);

  protected readonly display = computed(() => {
    const value = this.value();
    return typeof value === 'number' ? formatNumber(value) : value;
  });
}
