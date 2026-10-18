import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { channelName } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { Pagination } from '../../../../ui/pagination';
import { Skeleton } from '../../../../ui/skeleton';
import { SyncRunTable } from '../../../integrations/sync/sync-run-table';
import type { ConnectionDialogData } from './replace-link-dialog';

const PAGE_SIZE = 10;

/** Recent sync runs of one calendar connection. */
@Component({
  selector: 'app-sync-history-dialog',
  imports: [Button, Callout, DialogLayout, Pagination, Skeleton, SyncRunTable],
  template: `
    <app-dialog-layout
      [heading]="title"
      description="Every time we read this calendar: what triggered it, what the platform answered and what changed."
    >
      @if (errorMessage(); as message) {
        <app-callout tone="danger" heading="Sync history could not be loaded" role="alert">
          {{ message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="runs.reload()">Try again</button>
          </div>
        </app-callout>
      } @else if (page(); as result) {
        @if (result.items.length) {
          <div class="-mx-6 border-y border-line">
            <app-sync-run-table [runs]="result.items" [caption]="title" />
          </div>
          <app-pagination
            class="-mx-4"
            [page]="result.page"
            [pageSize]="result.pageSize"
            [total]="result.total"
            (pageChange)="pageNumber.set($event)"
          />
        } @else {
          <p class="py-6 text-center">
            No syncs yet. The first one starts right after a calendar is connected.
          </p>
        }
      } @else {
        <div aria-busy="true" class="space-y-3 py-2">
          <span class="sr-only">Loading sync history</span>
          @for (row of [1, 2, 3, 4]; track row) {
            <app-skeleton class="h-8 w-full" />
          }
        </div>
      }
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Close</button>
      </div>
    </app-dialog-layout>
  `,
})
export class SyncHistoryDialog {
  protected readonly ref = inject(DialogRef);
  private readonly data = inject<ConnectionDialogData>(DIALOG_DATA);
  private readonly api = inject(ConnectionsApi);

  protected readonly title = `Sync history: ${this.data.connection.label ?? channelName(this.data.connection.channel)}`;
  protected readonly pageNumber = signal(1);
  protected readonly runs = resource({
    params: () => ({ page: this.pageNumber() }),
    loader: ({ params }) =>
      this.api.syncRuns(this.data.orgId, {
        connectionId: this.data.connection.id,
        page: params.page,
        pageSize: PAGE_SIZE,
      }),
  });
  protected readonly page = computed(() => (this.runs.hasValue() ? this.runs.value() : undefined));
  protected readonly errorMessage = computed(() => {
    const error = this.runs.error();
    return error ? toApiError(error).message : null;
  });
}
