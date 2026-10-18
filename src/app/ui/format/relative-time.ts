import type { IsoDateTime } from '@stayledger/contracts';
import { UI_LOCALE } from './locale';

const relative = new Intl.RelativeTimeFormat(UI_LOCALE, { numeric: 'auto', style: 'short' });

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/** Upper bound (exclusive) of the distance each unit is used for. */
const STEPS: readonly [Intl.RelativeTimeFormatUnit, number, number][] = [
  ['minute', MINUTE, 45 * MINUTE],
  ['hour', HOUR, 22 * HOUR],
  ['day', DAY, 6 * DAY],
  ['week', WEEK, 4 * WEEK],
  ['month', MONTH, 11 * MONTH],
];

/**
 * Short relative time for an ISO instant: "just now", "5 min ago", "in 2 hr",
 * "yesterday", "3 wk ago". Pass `now` from a ticking signal to keep it fresh.
 */
export function formatRelativeTime(instant: IsoDateTime, now: Date = new Date()): string {
  const diff = new Date(instant).getTime() - now.getTime();
  const distance = Math.abs(diff);
  if (distance < 45 * SECOND) return 'just now';
  for (const [unit, size, limit] of STEPS) {
    if (distance < limit) return relative.format(Math.round(diff / size) || Math.sign(diff), unit);
  }
  return relative.format(Math.round(diff / YEAR) || Math.sign(diff), 'year');
}
