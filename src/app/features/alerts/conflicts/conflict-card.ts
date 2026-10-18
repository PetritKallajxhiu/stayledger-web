import { Component, computed, inject, input, output, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  addDays,
  type Conflict,
  type ConflictStatus,
  type ConflictType,
  type Reservation,
} from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { ReservationsApi } from '../../../core/data/reservations-api';
import { SEVERITY_META } from '../../../shared/alerts/alert-severity';
import { conflictTypeLabel, entryName } from '../../../shared/reservations/reservation-labels';
import { ReservationStatusBadge } from '../../../shared/reservations/reservation-status-badge';
import { SourceBadge } from '../../../shared/reservations/source-badge';
import { Badge, type Tone } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { ChannelBadge } from '../../../ui/channel-badge';
import { DialogService } from '../../../ui/dialog';
import {
  DateRangePipe,
  DateTimePipe,
  NightsPipe,
  RelativeTimePipe,
} from '../../../ui/format/pipes';
import { Skeleton } from '../../../ui/skeleton';
import { ToastService } from '../../../ui/toast';

/** What to do about each conflict type; the type names come from `conflictTypeLabel`. */
const CONFLICT_EXPLANATIONS: Readonly<Record<ConflictType, string>> = {
  double_booking:
    'Two guest reservations overlap. Cancel or move one of them on its platform; the conflict clears after the next sync no longer shows the overlap.',
  reservation_overlaps_block:
    'A guest reservation falls on dates that are blocked elsewhere. Check whether the block is still needed, or mark it as a closure if it mirrors this stay.',
};

export const CONFLICT_STATUS_META: Readonly<Record<ConflictStatus, { label: string; tone: Tone }>> =
  {
    open: { label: 'Open', tone: 'danger' },
    resolved: { label: 'Resolved', tone: 'success' },
    dismissed: { label: 'Dismissed', tone: 'neutral' },
  };

/** Days of context shown before the overlap when opening the calendar. */
const CALENDAR_LEAD_DAYS = 3;

/** One detected overlap with both entries involved and what to do about it. */
@Component({
  selector: 'app-conflict-card',
  imports: [
    Badge,
    Button,
    ChannelBadge,
    DateRangePipe,
    DateTimePipe,
    NightsPipe,
    RelativeTimePipe,
    ReservationStatusBadge,
    RouterLink,
    Skeleton,
    SourceBadge,
  ],
  templateUrl: './conflict-card.html',
})
export class ConflictCard {
  private readonly api = inject(ReservationsApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly conflict = input.required<Conflict>();
  readonly orgId = input.required<string>();
  readonly propertyName = input<string | null>(null);
  readonly canWrite = input(false);
  readonly now = input.required<Date>();
  readonly dismissed = output<Conflict>();

  protected readonly dismissing = signal(false);
  protected readonly name = entryName;
  protected readonly type = computed(() => ({
    label: conflictTypeLabel(this.conflict().type),
    explanation: CONFLICT_EXPLANATIONS[this.conflict().type],
  }));
  protected readonly severity = computed(() => SEVERITY_META[this.conflict().severity]);
  protected readonly statusMeta = computed(() => CONFLICT_STATUS_META[this.conflict().status]);
  protected readonly calendarQuery = computed(() => ({
    start: addDays(this.conflict().overlapStart, -CALENDAR_LEAD_DAYS),
    property: this.conflict().propertyId,
  }));

  /** Stable while the same two entries are involved, so a status change does not refetch them. */
  private readonly reservationIds = computed(() => this.conflict().reservationIds, {
    equal: (a, b) => a[0] === b[0] && a[1] === b[1],
  });

  /** Both entries; one that cannot be loaded (e.g. since removed) is `null`. */
  protected readonly entries = resource({
    params: () => ({ orgId: this.orgId(), ids: this.reservationIds() }),
    loader: ({ params }) =>
      Promise.all(
        params.ids.map((id) =>
          this.api.get(params.orgId, id).catch((): Reservation | null => null),
        ),
      ),
  });
  protected readonly loadedEntries = computed(() =>
    this.entries.hasValue() ? this.entries.value() : null,
  );

  protected async dismiss(): Promise<void> {
    if (this.dismissing()) return;
    const confirmed = await this.dialogs.confirm({
      heading: 'Dismiss this conflict?',
      message:
        'Use this when you know the overlap is fine, for example a block you placed for the same guest. It stays dismissed while these two entries overlap. Nothing changes on the platforms.',
      confirmLabel: 'Dismiss conflict',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.dismissing.set(true);
    try {
      const updated = await this.api.dismissConflict(this.orgId(), this.conflict().id);
      this.toasts.success('Conflict dismissed');
      this.dismissed.emit(updated);
    } catch (error) {
      this.toasts.error('Could not dismiss the conflict', { message: toApiError(error).message });
    } finally {
      this.dismissing.set(false);
    }
  }
}
