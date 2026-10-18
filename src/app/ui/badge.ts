import { booleanAttribute, Component, input } from '@angular/core';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

/**
 * Short status label. Colour is never the only signal: the text must say
 * the status too.
 *
 * ```html
 * <app-badge tone="warning" dot>Approaching limit</app-badge>
 * ```
 */
@Component({
  selector: 'app-badge',
  host: { class: 'ui-badge', '[attr.data-tone]': 'tone()' },
  template: `
    @if (dot()) {
      <span class="ui-badge-dot" aria-hidden="true"></span>
    }
    <ng-content />
  `,
})
export class Badge {
  readonly tone = input<Tone>('neutral');
  readonly dot = input(false, { transform: booleanAttribute });
}
