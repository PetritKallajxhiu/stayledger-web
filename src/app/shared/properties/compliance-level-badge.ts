import { Component, computed, input } from '@angular/core';
import type { ComplianceLevel } from '@stayledger/contracts';
import { Badge, type Tone } from '../../ui/badge';

export interface ComplianceLevelMeta {
  label: string;
  tone: Tone;
  /** One sentence for detail views and the badge's accessible text. */
  description: string;
}

/** Plain-language label, tone and explanation for each night-cap level. */
export const COMPLIANCE_LEVEL_META: Readonly<Record<ComplianceLevel, ComplianceLevelMeta>> = {
  not_tracked: {
    label: 'Not tracked',
    tone: 'neutral',
    description: 'No night-cap rule is set for this property.',
  },
  ok: {
    label: 'Within limit',
    tone: 'success',
    description: 'Nights this year are comfortably below the cap.',
  },
  approaching: {
    label: 'Approaching limit',
    tone: 'warning',
    description: 'Nights this year are close to the cap.',
  },
  at_limit: {
    label: 'Limit reached',
    tone: 'danger',
    description: 'Current bookings use every night the cap allows.',
  },
  over_limit: {
    label: 'Over limit',
    tone: 'danger',
    description: 'Current bookings exceed the cap.',
  },
};

/**
 * Night-cap status of a property:
 * `<app-compliance-level-badge [level]="property.stats.complianceLevel" />`.
 */
@Component({
  selector: 'app-compliance-level-badge',
  imports: [Badge],
  host: { class: 'inline-flex' },
  template: `
    <app-badge [tone]="meta().tone" dot [attr.title]="meta().description">
      <span class="sr-only">Night cap:</span>
      {{ meta().label }}
    </app-badge>
  `,
})
export class ComplianceLevelBadge {
  readonly level = input.required<ComplianceLevel>();
  protected readonly meta = computed(() => COMPLIANCE_LEVEL_META[this.level()]);
}
