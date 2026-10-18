import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import {
  addDays,
  type BookingChannel,
  type CalendarResponse,
  type IsoDate,
  type Reservation,
  todayIn,
} from '@stayledger/contracts';
import { firstValueFrom, map } from 'rxjs';
import { toApiError } from '../../core/api/api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { openReservationForm } from '../../shared/reservations/reservation-form';
import { entryTitle } from '../../shared/reservations/reservation-labels';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Card } from '../../ui/card';
import { DialogService } from '../../ui/dialog';
import { EmptyState } from '../../ui/empty-state';
import { formatDateRange } from '../../ui/format/dates';
import { injectNow } from '../../ui/format/now';
import { PageHeader } from '../../ui/page-header';
import { CalendarAgenda } from './calendar-agenda';
import {
  CalendarEntryDrawer,
  type EntryDrawerData,
  type EntryDrawerResult,
} from './calendar-entry-drawer';
import { agendaGroups, buildTimelineRows, windowDays } from './calendar-layout';
import { CalendarLegend } from './calendar-legend';
import {
  calendarQueryParams,
  type CalendarParams,
  type CalendarZoom,
  fetchRange,
  parseCalendarParams,
  shiftStart,
} from './calendar-params';
import { CalendarSkeleton } from './calendar-skeleton';
import { CalendarTimeline } from './calendar-timeline';
import { CalendarToolbar, type CalendarView } from './calendar-toolbar';

/** Below Tailwind's `sm` breakpoint the agenda list is offered (and preferred). */
const NARROW_QUERY = '(max-width: 39.98rem)';

interface LoadedWindow {
  response: CalendarResponse;
  start: IsoDate;
  days: CalendarZoom;
}

/**
 * The multi-property calendar: every stay and blocked night from connected
 * calendars and manual entries, for a window of 14, 30 or 60 days kept in the
 * URL. While a new window loads, the previous one stays on screen.
 */
@Component({
  selector: 'app-calendar-page',
  imports: [
    Button,
    Callout,
    CalendarAgenda,
    CalendarLegend,
    CalendarSkeleton,
    CalendarTimeline,
    CalendarToolbar,
    Card,
    EmptyState,
    NgIcon,
    PageHeader,
    RouterLink,
  ],
  templateUrl: './calendar-page.html',
})
export class CalendarPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly org = inject(OrgContext);
  private readonly api = inject(ReservationsApi);
  private readonly dialogs = inject(DialogService);
  private readonly now = injectNow(60_000);

  protected readonly orgId = computed(() => this.org.orgId() ?? '');
  protected readonly canWrite = computed(() => this.org.can('reservations:write'));
  protected readonly canAddProperty = computed(() => this.org.can('properties:write'));
  private readonly timezone = computed(() => this.org.organization()?.timezone ?? 'UTC');
  /** Today in the workspace's time zone, not the viewer's. */
  protected readonly today = computed(() => todayIn(this.timezone(), this.now()));

  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly params = computed(() => parseCalendarParams(this.query(), this.today()));

  protected readonly calendar = resource({
    params: () => {
      const orgId = this.org.orgId();
      if (!orgId) return undefined;
      const { start, days, propertyId } = this.params();
      return { orgId, start, days, propertyId };
    },
    loader: async ({ params }): Promise<LoadedWindow> => {
      const response = await this.api.calendar(params.orgId, {
        ...fetchRange(params.start, params.days),
        propertyIds: params.propertyId ? [params.propertyId] : undefined,
      });
      return { response, start: params.start, days: params.days };
    },
  });

  /** The last loaded window, kept while the next one loads so the grid does not flash. */
  protected readonly shown = linkedSignal<LoadedWindow | undefined, LoadedWindow | undefined>({
    source: () => (this.calendar.hasValue() ? this.calendar.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  /** Platform copies of dates we published (echoes) are hidden unless asked for. */
  protected readonly showCopies = signal(false);
  protected readonly copyCount = computed(
    () => this.shown()?.response.entries.filter((entry) => entry.echo).length ?? 0,
  );
  /** The loaded window with copies removed unless they are shown. */
  private readonly visible = computed<LoadedWindow | undefined>(() => {
    const shown = this.shown();
    if (!shown || this.showCopies()) return shown;
    return {
      ...shown,
      response: { ...shown.response, entries: shown.response.entries.filter((e) => !e.echo) },
    };
  });

  protected readonly days = computed(() => {
    const shown = this.shown();
    return shown ? windowDays(shown.start, shown.days, this.today()) : [];
  });
  protected readonly rows = computed(() => {
    const shown = this.visible();
    return shown ? buildTimelineRows(shown.response, shown.start, shown.days) : [];
  });
  protected readonly agenda = computed(() => {
    const shown = this.visible();
    return shown ? agendaGroups(shown.response.entries, shown.start, shown.days) : [];
  });
  /** False once a load shows the workspace has no active properties to book. */
  protected readonly hasProperties = computed(
    () => (this.shown()?.response.properties.length ?? 1) > 0,
  );
  protected readonly visibleCount = computed(() =>
    this.rows().reduce((total, row) => total + row.bars.length, 0),
  );
  protected readonly channelsInView = computed(
    () =>
      new Set(
        this.rows().flatMap((row) =>
          row.bars.map((bar) => bar.entry.channel).filter((c): c is BookingChannel => !!c),
        ),
      ),
  );
  protected readonly emptyRange = computed(() => {
    const shown = this.shown();
    return shown ? formatDateRange(shown.start, addDays(shown.start, shown.days - 1)) : '';
  });
  protected readonly errorMessage = computed(() => {
    const error = this.calendar.error();
    return error ? toApiError(error).message : null;
  });

  protected readonly narrow = toSignal(
    inject(BreakpointObserver)
      .observe(NARROW_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  private readonly chosenView = signal<CalendarView | null>(null);
  /** Agenda by default on phones, timeline everywhere else. */
  protected readonly view = computed<CalendarView>(() =>
    this.narrow() ? (this.chosenView() ?? 'agenda') : 'timeline',
  );

  protected navigate(step: -1 | 0 | 1): void {
    const params = this.params();
    const start = step === 0 ? this.today() : shiftStart(params.start, params.days, step);
    this.update({ ...params, start });
  }

  protected setZoom(days: CalendarZoom): void {
    this.update({ ...this.params(), days });
  }

  protected setProperty(propertyId: string | null): void {
    this.update({ ...this.params(), propertyId });
  }

  protected toggleCopies(): void {
    this.showCopies.update((shown) => !shown);
  }

  protected setView(view: CalendarView): void {
    this.chosenView.set(view);
  }

  protected showAllProperties(): void {
    this.setProperty(null);
  }

  protected retry(): void {
    this.calendar.reload();
  }

  protected async newReservation(): Promise<void> {
    const saved = await openReservationForm(this.dialogs, {
      orgId: this.org.requireOrgId(),
      propertyId: this.params().propertyId ?? undefined,
    });
    if (saved) this.calendar.reload();
  }

  protected async openEntry(entry: Reservation): Promise<void> {
    const shown = this.shown();
    const property = shown?.response.properties.find((p) => p.id === entry.propertyId);
    if (!shown || !property) return;
    const entries = new Map(shown.response.entries.map((e) => [e.id, e]));
    const data: EntryDrawerData = {
      orgId: this.org.requireOrgId(),
      entry,
      property,
      conflicts: shown.response.conflicts
        .filter((c) => entry.openConflictIds.includes(c.id))
        .map((conflict) => {
          const otherId = conflict.reservationIds.find((id) => id !== entry.id);
          return { conflict, other: (otherId && entries.get(otherId)) || null };
        }),
      canEdit: this.canWrite(),
    };
    const ref = this.dialogs.openDrawer<EntryDrawerResult, EntryDrawerData, CalendarEntryDrawer>(
      CalendarEntryDrawer,
      { ariaLabel: `${entryTitle(entry)} details`, side: 'right', width: '26rem', data },
    );
    const result = await firstValueFrom(ref.closed);
    if (result !== 'edit') return;
    const saved = await openReservationForm(this.dialogs, {
      orgId: this.org.requireOrgId(),
      reservation: entry,
    });
    if (saved) this.calendar.reload();
  }

  private update(next: CalendarParams): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: calendarQueryParams(next, this.today()),
      queryParamsHandling: 'merge',
    });
  }
}
