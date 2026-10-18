import { Component } from '@angular/core';
import { PLANS } from '@stayledger/contracts';
import { Card } from '../../ui/card';

const intervals = Object.values(PLANS).map((plan) => plan.entitlements.minSyncIntervalMinutes);
/** "10–30": how often we read feeds across plans. */
const READ_INTERVAL = `${Math.min(...intervals)}–${Math.max(...intervals)}`;

interface SyncStage {
  title: string;
  detail: string;
}

const STAGES: readonly SyncStage[] = [
  {
    title: 'Each platform exports a calendar link',
    detail: 'Airbnb, Booking.com, Vrbo and others publish your booked nights as an iCal link.',
  },
  {
    title: `We read every link every ${READ_INTERVAL} minutes`,
    detail:
      'How often depends on your plan. Overlapping stays and broken links raise an alert as soon as we see them.',
  },
  {
    title: 'We publish one link per platform',
    detail: 'It combines stays and blocks from every other source, plus your manual entries.',
  },
  {
    title: 'Each platform reads it on its own schedule',
    detail: 'Airbnb checks about every 3 hours; other platforms vary from minutes to hours.',
  },
];

/** "How calendar sync works": the iCal round trip and why it means detection, not prevention. */
@Component({
  selector: 'app-sync-explainer',
  imports: [Card],
  template: `
    <app-card heading="How calendar sync works">
      <ol class="space-y-4">
        @for (stage of stages; track stage.title; let i = $index) {
          <li class="flex gap-3">
            <span
              class="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold text-ink-muted tabular-nums"
              aria-hidden="true"
              >{{ i + 1 }}</span
            >
            <div class="min-w-0">
              <p class="text-sm font-medium text-ink">{{ stage.title }}</p>
              <p class="mt-0.5 text-caption text-ink-muted">{{ stage.detail }}</p>
            </div>
          </li>
        }
      </ol>
      <div class="mt-5 border-t border-line pt-4 text-caption text-ink-muted">
        <p class="font-medium text-ink">Why we detect rather than prevent</p>
        <p class="mt-1">
          Between those reads, a guest can still book the same nights on another platform. No
          calendar link can close that gap, so Stayledger alerts you quickly instead of promising
          double bookings cannot happen.
        </p>
      </div>
    </app-card>
  `,
})
export class SyncExplainer {
  protected readonly stages = STAGES;
}
