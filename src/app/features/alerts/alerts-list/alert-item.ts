import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Alert } from '@stayledger/contracts';
import { NgIcon } from '@ng-icons/core';
import { Badge } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { DateTimePipe, RelativeTimePipe } from '../../../ui/format/pipes';
import { SEVERITY_META } from '../../../shared/alerts/alert-severity';
import { alertAction } from './alert-grouping';

/** One alert: what happened, where, since when, who has seen it, and what to do. */
@Component({
  selector: 'app-alert-item',
  imports: [Badge, Button, DateTimePipe, NgIcon, RelativeTimePipe, RouterLink],
  host: { class: 'flex gap-3 px-5 py-4' },
  template: `
    @let a = alert();
    <ng-icon
      [name]="meta().icon"
      size="1.125rem"
      class="mt-0.5 shrink-0"
      [class]="meta().iconClass"
      aria-hidden="true"
    />
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 class="text-sm font-semibold text-ink">{{ a.title }}</h3>
        <app-badge [tone]="meta().tone">{{ meta().label }}</app-badge>
        @if (a.status === 'acknowledged') {
          <app-badge>Acknowledged</app-badge>
        } @else if (a.status === 'resolved') {
          <app-badge tone="success" dot>Resolved</app-badge>
        }
      </div>
      <p class="mt-1 text-sm text-ink-muted">{{ a.message }}</p>
      <p class="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-caption text-ink-subtle">
        @if (propertyName(); as name) {
          <a
            [routerLink]="['/app', orgId(), 'properties', a.propertyId]"
            class="font-medium text-ink-muted hover:text-ink hover:underline"
            >{{ name }}</a
          >
        }
        <span>
          Raised
          <time [attr.datetime]="a.createdAt" [attr.title]="a.createdAt | dateTime">{{
            a.createdAt | relativeTime: now()
          }}</time>
        </span>
        @if (a.updatedAt !== a.createdAt && a.status !== 'resolved') {
          <span>
            Updated
            <time [attr.datetime]="a.updatedAt" [attr.title]="a.updatedAt | dateTime">{{
              a.updatedAt | relativeTime: now()
            }}</time>
          </span>
        }
        @if (a.resolvedAt; as resolved) {
          <span>
            Resolved
            <time [attr.datetime]="resolved" [attr.title]="resolved | dateTime">{{
              resolved | relativeTime: now()
            }}</time>
          </span>
        }
        @if (a.acknowledgedBy; as by) {
          <span>Acknowledged by {{ by.name }}</span>
        }
      </p>
      @if (action() || (canManage() && a.status === 'open')) {
        <div class="mt-3 flex flex-wrap gap-2">
          @if (action(); as act) {
            <a appButton size="sm" [routerLink]="act.link" [queryParams]="act.queryParams">{{
              act.label
            }}</a>
          }
          @if (canManage() && a.status === 'open') {
            <button
              type="button"
              appButton
              size="sm"
              variant="ghost"
              [loading]="acknowledging()"
              (click)="acknowledge.emit(a)"
            >
              <ng-icon name="lucideCheck" aria-hidden="true" />
              Acknowledge
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class AlertItem {
  readonly alert = input.required<Alert>();
  readonly orgId = input.required<string>();
  readonly propertyName = input<string | null>(null);
  readonly canManage = input(false);
  readonly acknowledging = input(false);
  /** The ticking clock of the list, so relative times stay fresh. */
  readonly now = input.required<Date>();
  readonly acknowledge = output<Alert>();

  protected readonly meta = computed(() => SEVERITY_META[this.alert().severity]);
  protected readonly action = computed(() => {
    const action = alertAction(this.alert());
    return action ? { ...action, link: ['/app', this.orgId(), ...action.path] } : null;
  });
}
