import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type PlanSummary, todayIn } from '@stayledger/contracts';
import { Badge } from '../../../ui/badge';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { injectNow } from '../../../ui/format/now';
import { CalendarDatePipe, CountPipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { ProgressMeter } from '../../../ui/progress-meter';

interface Usage {
  label: string;
  used: number;
  limit: number | null;
}

/**
 * Current plan, trial end, and usage against the plan's limits, with an
 * honest note that billing is not live and prices are provisional.
 */
@Component({
  selector: 'app-plan-card',
  imports: [
    Badge,
    CalendarDatePipe,
    Callout,
    Card,
    CountPipe,
    ProgressMeter,
    RelativeTimePipe,
    RouterLink,
  ],
  template: `
    <app-card
      heading="Plan"
      description="What this workspace includes and how much of it is in use."
    >
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-base font-semibold text-ink">{{ plan().name }}</p>
        @if (plan().tier === 'trial') {
          <app-badge tone="brand">Everything included</app-badge>
        }
      </div>
      @if (trialEnd(); as end) {
        <p class="mt-1 text-sm text-ink-muted">
          Trial {{ end.past ? 'ended' : 'ends' }} on {{ end.date | calendarDate }} ({{
            end.instant | relativeTime: now()
          }}).
        </p>
      }

      <div class="mt-5 grid gap-5 sm:grid-cols-2">
        @for (item of usage(); track item.label) {
          @if (item.limit !== null) {
            <app-progress-meter [label]="item.label" [value]="item.used" [max]="item.limit" />
          } @else {
            <div>
              <p class="text-caption font-medium text-ink-muted">{{ item.label }}</p>
              <p class="mt-1 text-sm text-ink">
                <span class="font-semibold tabular-nums">{{ item.used | count }}</span>
                <span class="text-ink-muted"> · no limit</span>
              </p>
            </div>
          }
        }
      </div>
      <p class="mt-3 text-caption text-ink-subtle">
        Demo properties do not count toward the limit. Pending invitations also take a team seat.
      </p>

      <app-callout class="mt-5" tone="info" heading="Billing is not live yet">
        Stayledger does not take payments yet, so nothing is charged. Prices are provisional while
        we work with early hosts.
        <a routerLink="/pricing">See provisional pricing</a>
      </app-callout>
    </app-card>
  `,
})
export class PlanCard {
  readonly plan = input.required<PlanSummary>();
  /** The workspace's time zone, for the trial's end date. */
  readonly timezone = input.required<string>();

  protected readonly now = injectNow(60_000);
  protected readonly trialEnd = computed(() => {
    const instant = this.plan().trialEndsAt;
    if (!instant) return null;
    return {
      instant,
      date: todayIn(this.timezone(), new Date(instant)),
      past: new Date(instant).getTime() <= this.now().getTime(),
    };
  });
  protected readonly usage = computed<Usage[]>(() => {
    const { usage, entitlements } = this.plan();
    return [
      { label: 'Active properties', used: usage.properties, limit: entitlements.maxProperties },
      { label: 'Team members', used: usage.members, limit: entitlements.maxMembers },
    ];
  });
}
