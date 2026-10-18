import type { IsoDate, IsoDateTime } from '@stayledger/contracts';
import { UI_LOCALE } from './locale';

/**
 * Calendar dates (`YYYY-MM-DD`) are formatted in UTC so a stay never shifts
 * by a day because of the viewer's time zone. Output follows en-GB ordering:
 * day, short month, year.
 */
const dayMonthYear = new Intl.DateTimeFormat(UI_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

interface DateParts {
  day: string;
  month: string;
  year: string;
}

function toUtc(date: IsoDate): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day));
}

function parts(date: IsoDate): DateParts {
  const result: DateParts = { day: '', month: '', year: '' };
  for (const part of dayMonthYear.formatToParts(toUtc(date))) {
    if (part.type === 'day' || part.type === 'month' || part.type === 'year')
      result[part.type] = part.value;
  }
  return result;
}

/** "12 Jul 2026" */
export function formatDate(date: IsoDate): string {
  const { day, month, year } = parts(date);
  return `${day} ${month} ${year}`;
}

/**
 * A stay or any date span, collapsing the shared month and year:
 * "12–15 Jul 2026", "28 Jul – 2 Aug 2026", "30 Dec 2026 – 2 Jan 2027".
 * Pass `checkOut` as is: it is the departure day.
 */
export function formatDateRange(start: IsoDate, end: IsoDate): string {
  if (start === end) return formatDate(start);
  const a = parts(start);
  const b = parts(end);
  if (a.year !== b.year) return `${formatDate(start)} – ${formatDate(end)}`;
  if (a.month !== b.month) return `${a.day} ${a.month} – ${b.day} ${b.month} ${b.year}`;
  return `${a.day}–${b.day} ${b.month} ${b.year}`;
}

/** "12 Jul 2026, 14:05" for an ISO instant, in `timeZone` (defaults to the viewer's). */
export function formatDateTime(instant: IsoDateTime, timeZone?: string): string {
  return new Intl.DateTimeFormat(UI_LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(instant));
}
