import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { DashboardSummary } from '@stayledger/contracts';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';

/** Night-cap and registration status across tracked properties. */
@Component({
  selector: 'app-dashboard-compliance-card',
  imports: [Button, Card, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card
      heading="Compliance"
      description="Night caps and registration, across every platform."
    >
      <a
        cardActions
        appButton
        variant="link"
        size="sm"
        [routerLink]="['/app', orgId(), 'compliance']"
        >Compliance</a
      >
      @if (!compliance().tracked) {
        <p class="text-sm text-ink-muted">
          No property has a night cap or registration rule yet. Set one per property to count nights
          from all platforms together.
        </p>
        <a
          class="mt-3 inline-block"
          appButton
          variant="link"
          size="sm"
          [routerLink]="['/app', orgId(), 'compliance']"
          >Set up compliance</a
        >
      } @else {
        <dl class="grid grid-cols-2 gap-x-4 gap-y-4">
          <div>
            <dt class="text-caption text-ink-subtle">Tracked</dt>
            <dd class="mt-0.5 text-xl font-semibold text-ink tabular-nums">
              {{ compliance().tracked }}
            </dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">Approaching limit</dt>
            <dd
              class="mt-0.5 text-xl font-semibold tabular-nums"
              [class.text-ink]="!compliance().approaching"
              [class.text-warning-700]="compliance().approaching"
            >
              {{ compliance().approaching }}
            </dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">At or over limit</dt>
            <dd
              class="mt-0.5 text-xl font-semibold tabular-nums"
              [class.text-ink]="!compliance().atOrOverLimit"
              [class.text-danger-700]="compliance().atOrOverLimit"
            >
              {{ compliance().atOrOverLimit }}
            </dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">Missing registration</dt>
            <dd
              class="mt-0.5 text-xl font-semibold tabular-nums"
              [class.text-ink]="!compliance().missingRegistration"
              [class.text-warning-700]="compliance().missingRegistration"
            >
              {{ compliance().missingRegistration }}
            </dd>
          </div>
        </dl>
      }
    </app-card>
  `,
})
export class DashboardComplianceCard {
  readonly orgId = input.required<string>();
  readonly compliance = input.required<DashboardSummary['compliance']>();
}
