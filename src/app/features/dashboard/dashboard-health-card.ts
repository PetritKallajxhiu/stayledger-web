import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ConnectionHealth, DashboardSummary } from '@stayledger/contracts';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { HealthBadge } from '../../ui/health-badge';

/** Problems first, so they are read before the reassuring states. */
const ORDER: readonly ConnectionHealth[] = [
  'failing',
  'suspicious',
  'stale',
  'pending',
  'paused',
  'healthy',
];
const PROBLEMS: ReadonlySet<ConnectionHealth> = new Set(['failing', 'suspicious', 'stale']);

/** Calendar connections by sync health, with the ones that need fixing highlighted. */
@Component({
  selector: 'app-dashboard-health-card',
  imports: [Button, Card, HealthBadge, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card heading="Calendar health" [description]="description()">
      <a
        cardActions
        appButton
        variant="link"
        size="sm"
        [routerLink]="['/app', orgId(), 'integrations']"
        >Integrations</a
      >
      @if (!connections().total) {
        <p class="text-sm text-ink-muted">
          No calendars connected yet. Paste each platform's iCal link on a property to import its
          stays.
        </p>
        <a
          class="mt-3 inline-block"
          appButton
          variant="link"
          size="sm"
          [routerLink]="['/app', orgId(), 'properties']"
          >Connect a calendar</a
        >
      } @else {
        @if (problems()) {
          <p
            class="mb-4 rounded-control border border-warning-200 bg-warning-50 px-3 py-2 text-caption text-warning-800"
          >
            {{ problems() === 1 ? '1 calendar needs' : problems() + ' calendars need' }} attention.
            Stays from {{ problems() === 1 ? 'it' : 'them' }} may be out of date.
          </p>
        }
        <ul class="space-y-2.5">
          @for (row of rows(); track row.health) {
            <li class="flex items-center justify-between gap-3">
              <app-health-badge [health]="row.health" />
              <span
                class="text-sm font-semibold tabular-nums"
                [class.text-ink]="!row.problem"
                [class.text-danger-700]="row.health === 'failing'"
                [class.text-warning-700]="row.problem && row.health !== 'failing'"
                >{{ row.count }}</span
              >
            </li>
          }
        </ul>
      }
    </app-card>
  `,
})
export class DashboardHealthCard {
  readonly orgId = input.required<string>();
  readonly connections = input.required<DashboardSummary['connections']>();

  protected readonly rows = computed(() => {
    const counts = this.connections();
    return ORDER.filter((health) => counts[health] > 0).map((health) => ({
      health,
      count: counts[health],
      problem: PROBLEMS.has(health),
    }));
  });
  protected readonly problems = computed(() => {
    const c = this.connections();
    return c.failing + c.suspicious + c.stale;
  });
  protected readonly description = computed(() => {
    const total = this.connections().total;
    if (!total) return null;
    return total === 1 ? '1 calendar connected' : `${total} calendars connected`;
  });
}
