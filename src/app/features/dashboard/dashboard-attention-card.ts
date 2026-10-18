import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import type { Alert } from '@stayledger/contracts';
import { SEVERITY_META } from '../../shared/alerts/alert-severity';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { RelativeTimePipe } from '../../ui/format/pipes';

/** Latest open alerts and the open-conflict count, each leading to the alerts area. */
@Component({
  selector: 'app-dashboard-attention-card',
  imports: [Badge, Button, Card, NgIcon, RelativeTimePipe, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card
      heading="Needs attention"
      description="Open alerts from your calendars and night caps."
    >
      <a cardActions appButton variant="link" size="sm" [routerLink]="['/app', orgId(), 'alerts']"
        >All alerts</a
      >
      @if (conflicts()) {
        <a
          class="mb-4 flex items-center gap-3 rounded-control border border-danger-200 bg-danger-50 px-4 py-3 transition-colors hover:bg-danger-100"
          [routerLink]="['/app', orgId(), 'alerts', 'conflicts']"
        >
          <ng-icon name="lucideTriangleAlert" class="shrink-0 text-danger-700" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-medium text-danger-800">
              {{ conflicts() === 1 ? '1 open conflict' : conflicts() + ' open conflicts' }}
            </span>
            <span class="block text-caption text-ink-muted"
              >Overlapping stays or blocked dates. Check both platforms before the guests
              arrive.</span
            >
          </span>
          <ng-icon name="lucideChevronRight" class="shrink-0 text-danger-700" aria-hidden="true" />
        </a>
      }
      @if (alerts().length) {
        <ul class="divide-y divide-line">
          @for (alert of alerts(); track alert.id) {
            <li class="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <app-badge [tone]="severity[alert.severity].tone" dot class="mt-0.5 shrink-0">{{
                severity[alert.severity].label
              }}</app-badge>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium text-ink">{{ alert.title }}</p>
                <p class="line-clamp-2 text-caption text-ink-muted">{{ alert.message }}</p>
              </div>
              <time
                class="shrink-0 text-caption text-ink-subtle"
                [attr.datetime]="alert.createdAt"
                >{{ alert.createdAt | relativeTime: now() }}</time
              >
            </li>
          }
        </ul>
      } @else if (!conflicts()) {
        <p class="flex items-center gap-2 text-sm text-ink-muted">
          <ng-icon name="lucideCircleCheck" class="shrink-0 text-success-700" aria-hidden="true" />
          Nothing needs your attention. We check every calendar after each sync.
        </p>
      }
    </app-card>
  `,
})
export class DashboardAttentionCard {
  readonly orgId = input.required<string>();
  readonly alerts = input.required<readonly Alert[]>();
  readonly conflicts = input.required<number>();
  readonly now = input.required<Date>();

  protected readonly severity = SEVERITY_META;
}
