import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import {
  BLOCK_REASON_LABELS,
  type CalendarProperty,
  channelName,
  type Conflict,
  type Reservation,
} from '@stayledger/contracts';
import { ReservationStatusBadge } from '../../shared/reservations/reservation-status-badge';
import {
  conflictCounterpart,
  conflictTypeLabel,
  entryName,
  entryTitle,
  isImported,
} from '../../shared/reservations/reservation-labels';
import { SourceBadge } from '../../shared/reservations/source-badge';
import { Button, IconButton } from '../../ui/button';
import { ChannelBadge } from '../../ui/channel-badge';
import { formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { CalendarDatePipe, NightsPipe } from '../../ui/format/pipes';

export interface EntryDrawerData {
  orgId: string;
  entry: Reservation;
  property: CalendarProperty;
  /** Open conflicts involving the entry, with the other entry when it is in view. */
  conflicts: { conflict: Conflict; other: Reservation | null }[];
  canEdit: boolean;
}

/** Closing with `'edit'` asks the calendar to open the edit form. */
export type EntryDrawerResult = 'edit';

/** Details of one calendar entry, opened from a bar or an agenda item. */
@Component({
  selector: 'app-calendar-entry-drawer',
  imports: [
    Button,
    CalendarDatePipe,
    ChannelBadge,
    IconButton,
    NgIcon,
    NightsPipe,
    ReservationStatusBadge,
    RouterLink,
    SourceBadge,
  ],
  host: { class: 'flex min-h-full flex-col' },
  template: `
    <header class="flex items-start gap-3 border-b border-line px-5 py-4">
      <div class="min-w-0 flex-1">
        <p class="flex items-center gap-1.5 text-caption text-ink-subtle">
          <span
            class="size-2 shrink-0 rounded-full"
            [style.background-color]="data.property.color"
            aria-hidden="true"
          ></span>
          <span class="truncate">{{ data.property.name }}</span>
        </p>
        <h2 class="mt-1 text-base font-semibold text-ink text-balance">{{ name }}</h2>
        <p class="mt-0.5 text-sm text-ink-muted tabular-nums">
          {{ range }} <span aria-hidden="true">·</span> {{ nights }}
        </p>
      </div>
      <button
        type="button"
        appIconButton="Close details"
        variant="ghost"
        size="sm"
        (click)="ref.close()"
      >
        <ng-icon name="lucideX" aria-hidden="true" />
      </button>
    </header>

    <div class="flex-1 space-y-5 px-5 py-4">
      @if (data.conflicts.length) {
        <section
          class="rounded-card border border-danger-200 bg-danger-50 p-4"
          aria-labelledby="entry-conflicts-heading"
        >
          <h3
            id="entry-conflicts-heading"
            class="flex items-center gap-1.5 text-sm font-semibold text-danger-800"
          >
            <ng-icon name="lucideTriangleAlert" aria-hidden="true" />
            {{ data.conflicts.length === 1 ? 'Overlaps another entry' : 'Overlaps other entries' }}
          </h3>
          <ul class="mt-2 space-y-2 text-caption text-ink">
            @for (item of conflictItems; track item.id) {
              <li>
                <span class="font-medium">{{ item.type }}</span> with {{ item.other }}:
                <span class="tabular-nums">{{ item.range }}</span
                >, {{ item.nights }}
              </li>
            }
          </ul>
          <a
            class="mt-3 inline-block text-caption font-medium text-danger-800 underline underline-offset-2"
            [routerLink]="['/app', data.orgId, 'alerts', 'conflicts']"
            [queryParams]="{ propertyId: entry.propertyId }"
            (click)="ref.close()"
            >Review conflicts</a
          >
        </section>
      }

      <dl class="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-sm">
        <dt class="text-ink-subtle">Status</dt>
        <dd><app-reservation-status-badge [status]="entry.status" [kind]="entry.kind" /></dd>
        <dt class="text-ink-subtle">Platform</dt>
        <dd><app-channel-badge [channel]="entry.channel" nullLabel="None" /></dd>
        <dt class="text-ink-subtle">Source</dt>
        <dd><app-source-badge [reservation]="entry" /></dd>
        <dt class="text-ink-subtle">Check-in</dt>
        <dd class="tabular-nums">{{ entry.checkIn | calendarDate }}</dd>
        <dt class="text-ink-subtle">Check-out</dt>
        <dd class="tabular-nums">{{ entry.checkOut | calendarDate }}</dd>
        <dt class="text-ink-subtle">Nights</dt>
        <dd class="tabular-nums">{{ entry.nights | nights }}</dd>
        @if (entry.kind === 'reservation') {
          <dt class="text-ink-subtle">Guest</dt>
          <dd>
            @if (entry.guestName) {
              {{ entry.guestName }}
            } @else {
              <span class="text-ink-subtle">Guest name unknown</span>
            }
            @if (entry.guestCount) {
              <span class="text-ink-subtle">
                · {{ entry.guestCount }} {{ entry.guestCount === 1 ? 'guest' : 'guests' }}</span
              >
            }
          </dd>
        } @else {
          <dt class="text-ink-subtle">Reason</dt>
          <dd>{{ blockReason }}</dd>
        }
        @if (entry.externalRef) {
          <dt class="text-ink-subtle">Reference</dt>
          <dd class="ui-mono break-all">{{ entry.externalRef }}</dd>
        }
        @if (imported && entry.feedSummary) {
          <dt class="text-ink-subtle">Feed title</dt>
          <dd class="break-words">{{ entry.feedSummary }}</dd>
        }
        @if (entry.notes) {
          <dt class="text-ink-subtle">Notes</dt>
          <dd class="whitespace-pre-line break-words">{{ entry.notes }}</dd>
        }
      </dl>

      @if (imported) {
        <p class="text-caption text-ink-subtle">{{ importedNote }}</p>
      }
    </div>

    <footer class="flex flex-wrap gap-2 border-t border-line bg-surface-muted px-5 py-3">
      <a
        appButton
        variant="primary"
        size="sm"
        [routerLink]="['/app', data.orgId, 'reservations', entry.id]"
        (click)="ref.close()"
        >Open {{ entry.kind === 'block' ? 'entry' : 'reservation' }}</a
      >
      @if (data.canEdit) {
        <button type="button" appButton size="sm" (click)="ref.close('edit')">Edit</button>
      }
      <a
        appButton
        variant="ghost"
        size="sm"
        [routerLink]="['/app', data.orgId, 'properties', data.property.id]"
        (click)="ref.close()"
        >Open property</a
      >
    </footer>
  `,
})
export class CalendarEntryDrawer {
  protected readonly ref = inject<DialogRef<EntryDrawerResult>>(DialogRef);
  protected readonly data = inject<EntryDrawerData>(DIALOG_DATA);

  protected readonly entry = this.data.entry;
  protected readonly name = entryName(this.entry);
  protected readonly range = formatDateRange(this.entry.checkIn, this.entry.checkOut);
  protected readonly nights = formatNights(this.entry.nights);
  protected readonly imported = isImported(this.entry);
  protected readonly blockReason = BLOCK_REASON_LABELS[this.entry.blockReason ?? 'other'];
  protected readonly importedNote =
    this.entry.source === 'demo'
      ? 'Generated demo data, imported like a platform calendar.'
      : `Imported from the ${this.entry.channel ? channelName(this.entry.channel) : 'platform'} calendar feed. Dates follow the feed; guest details and notes can be added here.`;

  protected readonly conflictItems = this.data.conflicts.map(({ conflict, other }) => {
    const counterpart = conflictCounterpart(conflict, this.entry.id);
    return {
      id: conflict.id,
      type: conflictTypeLabel(conflict.type),
      other: other
        ? `${entryTitle(other)} (${formatDateRange(other.checkIn, other.checkOut)})`
        : counterpart.channel
          ? `a ${channelName(counterpart.channel)} entry`
          : 'a manual entry',
      range: formatDateRange(conflict.overlapStart, conflict.overlapEnd),
      nights: formatNights(conflict.nights),
    };
  });
}
