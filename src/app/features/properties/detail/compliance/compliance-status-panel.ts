import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  channelName,
  type ComplianceStatus,
  DATE_ONLY_CHANNELS,
  JURISDICTIONS,
} from '@stayledger/contracts';
import { ComplianceLevelBadge } from '../../../../shared/properties/compliance-level-badge';
import { registrationState } from '../../../../shared/properties/registration-state';
import { Badge } from '../../../../ui/badge';
import { Callout } from '../../../../ui/callout';
import { ChannelBadge } from '../../../../ui/channel-badge';
import { CalendarDatePipe, CountPipe, NightsPipe } from '../../../../ui/format/pipes';
import { ProgressMeter } from '../../../../ui/progress-meter';

const DATE_ONLY: readonly string[] = DATE_ONLY_CHANNELS;

/**
 * Where a property stands against its night cap this year: the meter, what
 * makes up the count, which platforms the nights came from, when the cap is
 * reached and whether hub links are blocking the rest of the year.
 */
@Component({
  selector: 'app-compliance-status-panel',
  imports: [
    Badge,
    CalendarDatePipe,
    Callout,
    ChannelBadge,
    ComplianceLevelBadge,
    CountPipe,
    NightsPipe,
    ProgressMeter,
    RouterLink,
  ],
  host: { class: 'block space-y-5' },
  template: `
    @let s = status();
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-sm text-ink-muted">
        {{ ruleName() ?? 'No rule chosen' }}
      </p>
      <app-compliance-level-badge [level]="s.level" />
    </div>

    @if (s.cap !== null) {
      <app-progress-meter
        [label]="'Nights let in ' + s.year"
        [value]="s.totalNights"
        [max]="s.cap"
        unit="nights"
      />
      <p class="text-sm text-ink">
        @if (overBy(); as over) {
          <span class="font-semibold text-danger-700 tabular-nums">{{ over | nights }}</span>
          over the cap.
        } @else if (s.remainingNights !== null) {
          <span class="font-semibold tabular-nums">{{ s.remainingNights | nights }}</span> left this
          year.
        }
        @if (s.limitReachedOn; as date) {
          Current bookings reach the cap on {{ date | calendarDate }}.
        }
      </p>
    } @else if (s.settings.jurisdiction) {
      <p class="text-sm text-ink">
        This rule has no night cap.
        <span class="font-semibold tabular-nums">{{ s.totalNights | nights }}</span> counted in
        {{ s.year }} so far.
      </p>
    } @else {
      <p class="text-sm text-ink-muted">
        Choose the local rule to count this property’s nights across every platform against its cap.
      </p>
    }

    @if (s.enforcementActive) {
      <app-callout tone="warning" heading="Hub links are blocking the rest of the year">
        The cap is reached, so every hub link for this property now closes the remaining nights of
        {{ s.year }}. Platforms apply it the next time they read the link.
      </app-callout>
    }

    @if (s.settings.jurisdiction) {
      <div>
        <h3 class="text-caption font-medium text-ink-subtle">How the count is made up</h3>
        <dl class="mt-2 divide-y divide-line text-sm">
          <div class="flex justify-between gap-3 py-1.5">
            <dt>Booked on your calendars</dt>
            <dd class="tabular-nums">{{ s.bookedNights | count }}</dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5 pl-3 text-ink-muted">
            <dt>of which already stayed</dt>
            <dd class="tabular-nums">{{ s.stayedNights | count }}</dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5">
            <dt>Let before tracking started</dt>
            <dd class="tabular-nums">{{ s.priorNights | count }}</dd>
          </div>
          <div class="flex justify-between gap-3 py-1.5 font-semibold text-ink">
            <dt>Total</dt>
            <dd class="tabular-nums">{{ s.totalNights | count }}</dd>
          </div>
        </dl>
      </div>

      @if (byChannel().length) {
        <div>
          <h3 class="text-caption font-medium text-ink-subtle">Nights by platform</h3>
          <ul class="mt-2 divide-y divide-line text-sm">
            @for (row of byChannel(); track row.channel) {
              <li class="flex justify-between gap-3 py-1.5">
                <app-channel-badge [channel]="row.channel" />
                <span class="tabular-nums">{{ row.nights | count }}</span>
              </li>
            }
          </ul>
        </div>
      }

      @if (dateOnlyPlatforms(); as platforms) {
        <p class="text-caption text-ink-subtle">
          {{ platforms }} only share unavailable dates, so a closure there counts as let nights
          until you mark it as a closure on the reservation.
          <a
            class="ui-link"
            [routerLink]="reservationsLink()"
            [queryParams]="{ propertyId: s.propertyId }"
            >Review reservations</a
          >
        </p>
      }

      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <span class="text-sm">{{ registrationLabel() }}</span>
        <app-badge [tone]="registration().tone" dot>{{ registration().label }}</app-badge>
      </div>
    }
  `,
})
export class ComplianceStatusPanel {
  readonly status = input.required<ComplianceStatus>();
  /** Router commands for the organization's reservations list. */
  readonly reservationsLink = input.required<readonly unknown[]>();

  protected readonly ruleName = computed(() => {
    const code = this.status().settings.jurisdiction;
    return code ? JURISDICTIONS[code].name : null;
  });
  protected readonly byChannel = computed(() =>
    [...this.status().byChannel]
      .filter((row) => row.nights > 0)
      .sort((a, b) => b.nights - a.nights),
  );
  protected readonly dateOnlyPlatforms = computed(() => {
    const names = this.byChannel()
      .filter((row) => DATE_ONLY.includes(row.channel))
      .map((row) => channelName(row.channel));
    if (!names.length) return null;
    return names.length > 1
      ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
      : names[0];
  });
  protected readonly overBy = computed(() => {
    const remaining = this.status().remainingNights;
    return remaining !== null && remaining < 0 ? -remaining : 0;
  });
  protected readonly registration = computed(() => registrationState(this.status().registration));
  protected readonly registrationLabel = computed(() => {
    const code = this.status().settings.jurisdiction;
    return code ? JURISDICTIONS[code].registration.label : 'Registration number';
  });
}
