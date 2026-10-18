import { booleanAttribute, Component, computed, input } from '@angular/core';
import { COMPLIANCE_APPROACHING_RATIO } from '@stayledger/contracts';
import { uniqueId } from './id';

export type MeterTone = 'ok' | 'warning' | 'danger';

/** At or over `max` is danger; at or over `warnAt` (a 0–1 share of max) is a warning. */
export function meterTone(
  value: number,
  max: number,
  warnAt = COMPLIANCE_APPROACHING_RATIO,
): MeterTone {
  if (max <= 0) return 'ok';
  if (value >= max) return 'danger';
  return value / max >= warnAt ? 'warning' : 'ok';
}

/**
 * A measured quantity against a limit, e.g. nights let against a city's
 * night cap. Exposed as role="meter" with min/max/now and a readable value.
 * `compact` drops the label row (it stays available to screen readers) but
 * keeps a short visible value such as "71/90", so the state never relies on
 * colour alone.
 *
 * ```html
 * <app-progress-meter label="Nights this year" [value]="62" [max]="90" unit="nights" />
 * <app-progress-meter label="Canal 2B nights" [value]="71" [max]="90" compact />
 * ```
 */
@Component({
  selector: 'app-progress-meter',
  host: { class: 'block' },
  template: `
    <div
      class="mb-1.5 flex items-baseline justify-between gap-3 text-caption"
      [class.sr-only]="compact()"
    >
      <span [id]="labelId" class="font-medium text-ink-muted">{{ label() }}</span>
      <span class="tabular-nums text-ink" aria-hidden="true">
        <span class="font-semibold">{{ value() }}</span> / {{ max() }} {{ unit() }}
      </span>
    </div>
    <div class="flex items-center gap-2">
      <div
        role="meter"
        class="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-sunken"
        aria-valuemin="0"
        [attr.aria-valuemax]="max()"
        [attr.aria-valuenow]="clamped()"
        [attr.aria-valuetext]="valueText()"
        [attr.aria-labelledby]="labelId"
      >
        <div
          class="h-full rounded-full transition-[width] duration-200"
          [class.bg-brand-600]="tone() === 'ok'"
          [class.bg-warning-600]="tone() === 'warning'"
          [class.bg-danger-600]="tone() === 'danger'"
          [style.width.%]="percent()"
        ></div>
      </div>
      @if (compact()) {
        <span
          class="shrink-0 text-caption tabular-nums"
          [class.text-ink-muted]="tone() === 'ok'"
          [class.text-warning-700]="tone() === 'warning'"
          [class.font-semibold]="tone() !== 'ok'"
          [class.text-danger-700]="tone() === 'danger'"
          aria-hidden="true"
          >{{ value() }}/{{ max() }}</span
        >
      }
    </div>
  `,
})
export class ProgressMeter {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  readonly unit = input('');
  readonly warnAt = input(COMPLIANCE_APPROACHING_RATIO);
  /** Hide the label row visually; a short "value/max" stays visible next to the bar. */
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly labelId = uniqueId('meter');
  protected readonly tone = computed(() => meterTone(this.value(), this.max(), this.warnAt()));
  protected readonly clamped = computed(() => Math.min(Math.max(this.value(), 0), this.max()));
  protected readonly percent = computed(() =>
    this.max() > 0 ? (this.clamped() / this.max()) * 100 : 0,
  );
  protected readonly valueText = computed(() => {
    const unit = this.unit() ? ` ${this.unit()}` : '';
    const over = this.value() > this.max() ? `, ${this.value() - this.max()} over the limit` : '';
    return `${this.value()} of ${this.max()}${unit}${over}`;
  });
}
