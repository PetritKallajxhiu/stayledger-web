import { Component } from '@angular/core';
import { Skeleton } from '../../ui/skeleton';

/** Bars at fixed, plausible positions (percent of the day area) so the placeholder reads as a timeline. */
const ROWS: readonly { left: number; width: number }[][] = [
  [
    { left: 4, width: 18 },
    { left: 30, width: 26 },
    { left: 68, width: 20 },
  ],
  [
    { left: 0, width: 12 },
    { left: 20, width: 34 },
    { left: 62, width: 14 },
  ],
  [
    { left: 10, width: 22 },
    { left: 44, width: 18 },
    { left: 76, width: 24 },
  ],
  [
    { left: 2, width: 28 },
    { left: 52, width: 30 },
  ],
  [
    { left: 16, width: 16 },
    { left: 40, width: 22 },
    { left: 80, width: 12 },
  ],
];

/** Loading placeholder shaped like the timeline: header, then one row per property. */
@Component({
  selector: 'app-calendar-skeleton',
  imports: [Skeleton],
  host: { class: 'block', 'aria-busy': 'true' },
  template: `
    <span class="sr-only">Loading calendar…</span>
    <div class="flex h-[4.25rem] items-end gap-4 border-b border-line px-4 pb-3">
      <app-skeleton class="h-3 w-16 shrink-0 sm:w-28" />
      <div class="flex flex-1 justify-between gap-1">
        @for (day of days; track $index) {
          <app-skeleton class="h-6 w-full max-w-6" />
        }
      </div>
    </div>
    @for (row of rows; track $index) {
      <div class="flex h-12 items-center gap-4 border-b border-line px-4 last:border-b-0">
        <app-skeleton class="h-4 w-16 shrink-0 sm:w-28" />
        <div class="relative h-6 flex-1">
          @for (bar of row; track $index) {
            <app-skeleton
              class="absolute inset-y-0"
              [style.left.%]="bar.left"
              [style.width.%]="bar.width"
            />
          }
        </div>
      </div>
    }
  `,
})
export class CalendarSkeleton {
  protected readonly rows = ROWS;
  protected readonly days = Array.from({ length: 14 });
}
