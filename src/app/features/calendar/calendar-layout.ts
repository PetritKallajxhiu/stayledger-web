import {
  addDays,
  type CalendarProperty,
  type CalendarResponse,
  channelName,
  type Conflict,
  diffDays,
  type IsoDate,
  type Reservation,
} from '@stayledger/contracts';
import { channelColor } from '../../ui/channel-badge';
import { UI_LOCALE } from '../../ui/format/locale';
import { formatNights } from '../../ui/format/numbers';
import {
  entryTitle,
  sourcePhrase,
  spokenDateRange,
} from '../../shared/reservations/reservation-labels';

/*
 * Timeline geometry. Every day is two grid columns (morning and afternoon),
 * so a stay starts in the middle of its check-in day and ends in the middle
 * of its check-out day, the way hosts read turnovers. Lines are numbered
 * from 1 at the left edge of the first visible day to `2 * days + 1` at the
 * right edge of the last; the component offsets them past the label column.
 * Stay dates are calendar dates: all maths goes through the contracts'
 * date helpers, never through local-time `Date` objects.
 */

const weekdayNarrow = new Intl.DateTimeFormat(UI_LOCALE, { weekday: 'narrow', timeZone: 'UTC' });
const weekdayLong = new Intl.DateTimeFormat(UI_LOCALE, { weekday: 'long', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat(UI_LOCALE, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthShort = new Intl.DateTimeFormat(UI_LOCALE, { month: 'short', timeZone: 'UTC' });
const dayHeading = new Intl.DateTimeFormat(UI_LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

function utc(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day));
}

export interface CalendarDay {
  date: IsoDate;
  /** 0-based position in the window. */
  index: number;
  dayOfMonth: number;
  /** "M", "T", … */
  weekdayInitial: string;
  /** "Monday" */
  weekdayName: string;
  isWeekend: boolean;
  isToday: boolean;
  isMonthStart: boolean;
}

export function windowDays(start: IsoDate, days: number, today: IsoDate): CalendarDay[] {
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(start, index);
    const value = utc(date);
    const weekday = value.getUTCDay();
    return {
      date,
      index,
      dayOfMonth: value.getUTCDate(),
      weekdayInitial: weekdayNarrow.format(value),
      weekdayName: weekdayLong.format(value),
      isWeekend: weekday === 0 || weekday === 6,
      isToday: date === today,
      isMonthStart: value.getUTCDate() === 1,
    };
  });
}

export interface MonthSpan {
  /** `YYYY-MM` */
  key: string;
  /** "October 2026" */
  label: string;
  /** "Oct", for spans too narrow for the full label. */
  shortLabel: string;
  startIndex: number;
  span: number;
}

/** Consecutive runs of days per month, for the header's month row. */
export function monthSpans(days: readonly CalendarDay[]): MonthSpan[] {
  const spans: MonthSpan[] = [];
  for (const day of days) {
    const key = day.date.slice(0, 7);
    const last = spans.at(-1);
    if (last?.key === key) {
      last.span += 1;
      continue;
    }
    const value = utc(day.date);
    spans.push({
      key,
      label: monthLong.format(value),
      shortLabel: monthShort.format(value),
      startIndex: day.index,
      span: 1,
    });
  }
  return spans;
}

export interface Placement {
  /** First grid line (1-based, 2 lines per day), after clipping. */
  startLine: number;
  /** Last grid line (exclusive end), after clipping. */
  endLine: number;
  /** The range starts before the window. */
  clippedStart: boolean;
  /** The range ends after the window. */
  clippedEnd: boolean;
}

/**
 * Where a range of nights `[start, end)` sits in a window of `days` days
 * from `windowStart`: from the middle of its first day to the middle of its
 * end day, clipped at the window edges. `null` when nothing of it is visible.
 */
export function placeRange(
  range: { start: IsoDate; end: IsoDate },
  windowStart: IsoDate,
  days: number,
): Placement | null {
  const lastLine = 2 * days + 1;
  const rawStart = 2 * diffDays(windowStart, range.start) + 2;
  const rawEnd = 2 * diffDays(windowStart, range.end) + 2;
  const startLine = Math.max(1, rawStart);
  const endLine = Math.min(lastLine, rawEnd);
  if (endLine <= startLine) return null;
  return { startLine, endLine, clippedStart: rawStart < 1, clippedEnd: rawEnd > lastLine };
}

export interface LaneAssignment {
  /** 0-based lane per entry id. */
  laneOf: ReadonlyMap<string, number>;
  /** At least 1, so empty rows keep their height. */
  laneCount: number;
}

/**
 * Stacks overlapping stays into lanes so none hides another. Entries are
 * placed in check-in order (longer stays first on ties) into the first lane
 * that is free by their check-in; a check-out and a check-in on the same day
 * share a lane, as turnovers do. Greedy first-fit on sorted intervals uses
 * the minimum number of lanes.
 */
export function assignLanes(
  entries: readonly Pick<Reservation, 'id' | 'checkIn' | 'checkOut'>[],
): LaneAssignment {
  const sorted = [...entries].sort(
    (a, b) =>
      a.checkIn.localeCompare(b.checkIn) ||
      b.checkOut.localeCompare(a.checkOut) ||
      a.id.localeCompare(b.id),
  );
  const laneEnds: IsoDate[] = [];
  const laneOf = new Map<string, number>();
  for (const entry of sorted) {
    let lane = laneEnds.findIndex((end) => end <= entry.checkIn);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = entry.checkOut;
    laneOf.set(entry.id, lane);
  }
  return { laneOf, laneCount: Math.max(1, laneEnds.length) };
}

/** Visible text on a bar: "Maria Lopez · 3 nights", "Airbnb · 2 nights", "Owner stay · 4 nights". */
export function barLabel(entry: Reservation): string {
  if (entry.echo && entry.channel) {
    return `Copy on ${channelName(entry.channel)} · ${formatNights(entry.nights)}`;
  }
  const guest = entry.kind === 'reservation' ? entry.guestName?.trim() : '';
  const name =
    guest ||
    (entry.kind === 'reservation' && entry.channel
      ? channelName(entry.channel)
      : entryTitle(entry));
  return `${name} · ${formatNights(entry.nights)}`;
}

/**
 * Full description for assistive technology, e.g. "Airbnb reservation,
 * Canal House Loft, 12 to 15 November, 3 nights, imported".
 */
export function barAriaLabel(entry: Reservation, propertyName: string): string {
  const parts = [entryTitle(entry)];
  if (entry.kind === 'reservation' && entry.guestName?.trim()) {
    parts.push(`guest ${entry.guestName.trim()}`);
  }
  parts.push(
    propertyName,
    spokenDateRange(entry.checkIn, entry.checkOut),
    formatNights(entry.nights),
    sourcePhrase(entry),
  );
  if (entry.status === 'tentative') parts.push('tentative');
  if (entry.echo) parts.push('copy of dates we published to this platform, not a separate stay');
  const conflicts = entry.openConflictIds.length;
  if (conflicts) parts.push(conflicts === 1 ? '1 conflict' : `${conflicts} conflicts`);
  return parts.join(', ');
}

export interface TimelineBar {
  entry: Reservation;
  lane: number;
  placement: Placement;
  label: string;
  ariaLabel: string;
  /** Channel colour; `null` for manual blocks. */
  color: string | null;
  hasConflict: boolean;
}

export interface ConflictMark {
  conflict: Conflict;
  placement: Placement;
}

export interface TimelineRow {
  property: CalendarProperty;
  laneCount: number;
  /** In check-in order (then lane), which is also the keyboard order. */
  bars: TimelineBar[];
  conflicts: ConflictMark[];
}

/** One row per property with its bars stacked into lanes and its conflict overlaps marked. */
export function buildTimelineRows(
  data: Pick<CalendarResponse, 'properties' | 'entries' | 'conflicts'>,
  start: IsoDate,
  days: number,
): TimelineRow[] {
  return data.properties.map((property) => {
    const placed = data.entries
      .filter((entry) => entry.propertyId === property.id && entry.status !== 'cancelled')
      .map((entry) => ({
        entry,
        placement: placeRange({ start: entry.checkIn, end: entry.checkOut }, start, days),
      }))
      .filter((item): item is { entry: Reservation; placement: Placement } => !!item.placement);
    const lanes = assignLanes(placed.map((item) => item.entry));
    const bars = placed
      .map(({ entry, placement }) => ({
        entry,
        placement,
        lane: lanes.laneOf.get(entry.id) ?? 0,
        label: barLabel(entry),
        ariaLabel: barAriaLabel(entry, property.name),
        color: channelColor(entry.channel),
        hasConflict: entry.openConflictIds.length > 0,
      }))
      .sort(
        (a, b) =>
          a.entry.checkIn.localeCompare(b.entry.checkIn) ||
          a.lane - b.lane ||
          a.entry.id.localeCompare(b.entry.id),
      );
    const conflicts = data.conflicts
      .filter((conflict) => conflict.propertyId === property.id && conflict.status === 'open')
      .map((conflict) => ({
        conflict,
        placement: placeRange(
          { start: conflict.overlapStart, end: conflict.overlapEnd },
          start,
          days,
        ),
      }))
      .filter((mark): mark is ConflictMark => !!mark.placement);
    return { property, laneCount: lanes.laneCount, bars, conflicts };
  });
}

export interface AgendaGroup {
  /** Check-in date of the entries, or `null` for stays that began before the window. */
  date: IsoDate | null;
  entries: Reservation[];
}

/**
 * The window's entries for the agenda view, each listed once: stays already
 * under way when the window starts first, then the rest grouped by check-in day.
 */
export function agendaGroups(
  entries: readonly Reservation[],
  start: IsoDate,
  days: number,
): AgendaGroup[] {
  const end = addDays(start, days);
  const visible = entries
    .filter((e) => e.status !== 'cancelled' && e.checkOut > start && e.checkIn < end)
    .sort(
      (a, b) =>
        a.checkIn.localeCompare(b.checkIn) ||
        a.checkOut.localeCompare(b.checkOut) ||
        a.id.localeCompare(b.id),
    );
  const groups: AgendaGroup[] = [];
  const ongoing = visible.filter((entry) => entry.checkIn < start);
  if (ongoing.length) groups.push({ date: null, entries: ongoing });
  for (const entry of visible) {
    if (entry.checkIn < start) continue;
    const last = groups.at(-1);
    if (last?.date === entry.checkIn) last.entries.push(entry);
    else groups.push({ date: entry.checkIn, entries: [entry] });
  }
  return groups;
}

/** "Monday 19 October" */
export function formatDayHeading(date: IsoDate): string {
  return dayHeading.format(utc(date)).replace(',', '');
}
