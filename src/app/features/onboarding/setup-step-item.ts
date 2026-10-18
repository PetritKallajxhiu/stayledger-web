import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import type { SetupStep } from './setup-steps';

/** One checklist step: number or check, what and why, status, and its call to action. */
@Component({
  selector: 'app-setup-step-item',
  imports: [Badge, Button, NgIcon, RouterLink],
  host: { class: 'ui-card flex flex-col gap-4 p-5 sm:flex-row sm:items-start' },
  template: `
    <span
      class="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums"
      [class]="step().done ? 'bg-success-50 text-success-700' : 'bg-surface-sunken text-ink-muted'"
      aria-hidden="true"
    >
      @if (step().done) {
        <ng-icon name="lucideCheck" />
      } @else {
        {{ number() }}
      }
    </span>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 class="text-sm font-semibold text-ink">{{ step().title }}</h3>
        @if (step().done) {
          <app-badge tone="success" dot>Done</app-badge>
        } @else if (step().optional) {
          <app-badge>Optional</app-badge>
        } @else {
          <app-badge tone="brand">To do</app-badge>
        }
      </div>
      <p class="mt-1 max-w-reading text-sm text-pretty text-ink-muted">{{ step().description }}</p>
      @if (!canAct()) {
        <p class="mt-2 text-caption text-ink-subtle">{{ step().whoCanDoIt }}</p>
      }
    </div>
    @if (canAct()) {
      <a
        appButton
        size="sm"
        class="self-start"
        [variant]="primary() ? 'primary' : 'secondary'"
        [routerLink]="step().action.commands"
        [queryParams]="step().action.queryParams ?? null"
      >
        {{ step().action.label }}
        <ng-icon name="lucideArrowRight" aria-hidden="true" />
      </a>
    }
  `,
})
export class SetupStepItem {
  readonly step = input.required<SetupStep>();
  readonly number = input.required<number>();
  /** The next step to take gets the page's single primary button. */
  readonly primary = input(false);
  /** False for members whose role cannot complete an unfinished step. */
  readonly canAct = input(true);
}
