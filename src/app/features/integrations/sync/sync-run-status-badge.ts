import { Component, computed, input } from '@angular/core';
import type { SyncRunStatus } from '@stayledger/contracts';
import { Badge } from '../../../ui/badge';
import { SYNC_RUN_STATUS_META } from './sync-run-text';

/** Outcome of one sync run: `<app-sync-run-status-badge [status]="run.status" />`. */
@Component({
  selector: 'app-sync-run-status-badge',
  imports: [Badge],
  host: { class: 'inline-flex' },
  template: `<app-badge [tone]="meta().tone" dot>{{ meta().label }}</app-badge>`,
})
export class SyncRunStatusBadge {
  readonly status = input.required<SyncRunStatus>();
  protected readonly meta = computed(() => SYNC_RUN_STATUS_META[this.status()]);
}
