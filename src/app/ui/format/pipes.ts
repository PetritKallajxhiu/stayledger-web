import { Pipe, type PipeTransform } from '@angular/core';
import type { IsoDate, IsoDateTime } from '@stayledger/contracts';
import { formatDate, formatDateRange, formatDateTime } from './dates';
import { formatNights, formatNumber } from './numbers';
import { formatRelativeTime } from './relative-time';

/** `{{ r.checkIn | dateRange: r.checkOut }}` → "12–15 Jul 2026" */
@Pipe({ name: 'dateRange' })
export class DateRangePipe implements PipeTransform {
  transform(start: IsoDate, end: IsoDate): string {
    return formatDateRange(start, end);
  }
}

/** `{{ alert.createdAt | dateTime: property.timezone }}` → "12 Jul 2026, 14:05" */
@Pipe({ name: 'dateTime' })
export class DateTimePipe implements PipeTransform {
  transform(instant: IsoDateTime, timeZone?: string): string {
    return formatDateTime(instant, timeZone);
  }
}

/** `{{ '2026-07-12' | calendarDate }}` → "12 Jul 2026" */
@Pipe({ name: 'calendarDate' })
export class CalendarDatePipe implements PipeTransform {
  transform(date: IsoDate): string {
    return formatDate(date);
  }
}

/** `{{ r.nights | nights }}` → "3 nights" */
@Pipe({ name: 'nights' })
export class NightsPipe implements PipeTransform {
  transform(nights: number): string {
    return formatNights(nights);
  }
}

/** `{{ total | count }}` → "1,320" */
@Pipe({ name: 'count' })
export class CountPipe implements PipeTransform {
  transform(value: number): string {
    return formatNumber(value);
  }
}

/**
 * `{{ c.lastSuccessAt | relativeTime: now() }}` → "5 min ago". The pipe is
 * pure: pass a `now` signal value (e.g. from `injectNow()`) so it re-renders.
 */
@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(instant: IsoDateTime, now?: Date): string {
    return formatRelativeTime(instant, now);
  }
}
