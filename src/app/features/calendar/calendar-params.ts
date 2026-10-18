import type { ParamMap, Params } from '@angular/router';
import { addDays, isIsoDate, type IsoDate } from '@stayledger/contracts';

/** Window sizes offered by the zoom control, in days. */
export const CALENDAR_ZOOMS = [14, 30, 60] as const;
export type CalendarZoom = (typeof CALENDAR_ZOOMS)[number];
export const DEFAULT_ZOOM: CalendarZoom = 30;

/** The calendar's state, kept in the URL: `?start=YYYY-MM-DD&days=14|30|60&property=<id>`. */
export interface CalendarParams {
  /** First visible day. */
  start: IsoDate;
  days: CalendarZoom;
  propertyId: string | null;
}

export function isCalendarZoom(value: unknown): value is CalendarZoom {
  return (CALENDAR_ZOOMS as readonly unknown[]).includes(value);
}

/** Reads the URL; anything missing or malformed falls back to today, 30 days and all properties. */
export function parseCalendarParams(query: Pick<ParamMap, 'get'>, today: IsoDate): CalendarParams {
  const start = query.get('start');
  const days = Number(query.get('days'));
  const property = query.get('property')?.trim();
  return {
    start: isIsoDate(start) ? start : today,
    days: isCalendarZoom(days) ? days : DEFAULT_ZOOM,
    propertyId: property || null,
  };
}

/**
 * Query params for a window. Defaults become `null`, which removes them
 * when merged, so `/calendar` always means "from today, 30 days".
 */
export function calendarQueryParams(params: CalendarParams, today: IsoDate): Params {
  return {
    start: params.start === today ? null : params.start,
    days: params.days === DEFAULT_ZOOM ? null : params.days,
    property: params.propertyId,
  };
}

/** Start of the window `steps` windows away (negative = earlier). */
export function shiftStart(start: IsoDate, days: number, steps: number): IsoDate {
  return addDays(start, steps * days);
}

/**
 * Range to request from the API. It starts one day early so a stay that
 * checks out on the first visible day still shows its final morning.
 */
export function fetchRange(start: IsoDate, days: number): { from: IsoDate; to: IsoDate } {
  return { from: addDays(start, -1), to: addDays(start, days) };
}
