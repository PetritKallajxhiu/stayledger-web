import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ActivityEvent } from '@stayledger/contracts';
import { Button } from '../../ui/button';
import { Card } from '../../ui/card';
import { RelativeTimePipe } from '../../ui/format/pipes';

/** The latest changes in the workspace: syncs, bookings, conflicts, team changes. */
@Component({
  selector: 'app-dashboard-activity-card',
  imports: [Button, Card, RelativeTimePipe, RouterLink],
  host: { class: 'block' },
  template: `
    <app-card heading="Recent activity">
      <a
        cardActions
        appButton
        variant="link"
        size="sm"
        [routerLink]="['/app', orgId(), 'alerts', 'activity']"
        >All activity</a
      >
      @if (events().length) {
        <ol class="space-y-3">
          @for (event of events(); track event.id) {
            <li class="flex gap-3">
              <span
                class="mt-2 size-1.5 shrink-0 rounded-full bg-line-control"
                aria-hidden="true"
              ></span>
              <div class="min-w-0">
                <p class="text-sm text-ink">{{ event.summary }}</p>
                <p class="text-caption text-ink-subtle">
                  <time [attr.datetime]="event.createdAt">{{
                    event.createdAt | relativeTime: now()
                  }}</time>
                  @if (event.actor.type === 'user' && event.actor.name) {
                    · {{ event.actor.name }}
                  }
                </p>
              </div>
            </li>
          }
        </ol>
      } @else {
        <p class="text-sm text-ink-muted">
          No activity yet. Syncs, new bookings and changes by your team show up here.
        </p>
      }
    </app-card>
  `,
})
export class DashboardActivityCard {
  readonly orgId = input.required<string>();
  readonly events = input.required<readonly ActivityEvent[]>();
  readonly now = input.required<Date>();
}
