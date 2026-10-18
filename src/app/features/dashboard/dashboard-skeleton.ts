import { Component } from '@angular/core';
import { Card } from '../../ui/card';
import { Skeleton } from '../../ui/skeleton';

/** Loading placeholder in the dashboard's final layout: figures, then two columns of cards. */
@Component({
  selector: 'app-dashboard-skeleton',
  imports: [Card, Skeleton],
  host: { class: 'block space-y-6', 'aria-busy': 'true' },
  template: `
    <span class="sr-only">Loading dashboard…</span>
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      @for (stat of four; track $index) {
        <div class="ui-card space-y-2 px-5 py-4">
          <app-skeleton class="h-3 w-24" />
          <app-skeleton class="h-7 w-14" />
          <app-skeleton class="h-3 w-28 max-w-full" />
        </div>
      }
    </div>
    <div class="grid gap-6 lg:grid-cols-3">
      <div class="space-y-6 lg:col-span-2">
        @for (card of two; track $index) {
          <app-card>
            <div class="space-y-4">
              <app-skeleton class="h-4 w-36" />
              @for (line of four; track $index) {
                <div class="flex items-center gap-3">
                  <app-skeleton class="h-5 w-16 rounded-full" />
                  <app-skeleton class="h-4 flex-1" />
                </div>
              }
            </div>
          </app-card>
        }
      </div>
      <div class="space-y-6">
        @for (card of two; track $index) {
          <app-card>
            <div class="space-y-3">
              <app-skeleton class="h-4 w-28" />
              <app-skeleton class="h-4 w-full" />
              <app-skeleton class="h-4 w-2/3" />
            </div>
          </app-card>
        }
      </div>
    </div>
  `,
})
export class DashboardSkeleton {
  protected readonly two = Array.from({ length: 2 });
  protected readonly four = Array.from({ length: 4 });
}
