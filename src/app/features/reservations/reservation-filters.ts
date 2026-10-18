import type { ParamMap, Params } from '@angular/router';
import {
  type BookingChannel,
  CHANNEL_KEYS,
  DEFAULT_PAGE_SIZE,
  isIsoDate,
  type IsoDate,
  RESERVATION_KINDS,
  RESERVATION_SOURCES,
  RESERVATION_STATUSES,
  type ReservationKind,
  type ReservationListQuery,
  type ReservationSource,
  type ReservationStatus,
} from '@stayledger/contracts';

/** Mirrors the API's limit on the search term. */
export const SEARCH_MAX_LENGTH = 100;

export type CheckInSort = 'checkIn' | '-checkIn';

/**
 * The reservation list's state, kept in the URL:
 * `?propertyId&status&kind&source&channel&from&to&search&sort&page`.
 */
export interface ReservationFilters {
  propertyId: string | null;
  status: ReservationStatus | null;
  kind: ReservationKind | null;
  source: ReservationSource | null;
  channel: BookingChannel | null;
  /** Stays overlapping [from, to). */
  from: IsoDate | null;
  to: IsoDate | null;
  search: string;
  sort: CheckInSort;
  page: number;
}

export const DEFAULT_FILTERS: ReservationFilters = {
  propertyId: null,
  status: null,
  kind: null,
  source: null,
  channel: null,
  from: null,
  to: null,
  search: '',
  sort: 'checkIn',
  page: 1,
};

const BOOKING_CHANNELS: readonly string[] = [...CHANNEL_KEYS, 'direct'];

function oneOf<T extends string>(allowed: readonly T[], value: string | null): T | null {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

/** Reads the URL; unknown or malformed values are ignored rather than sent to the API. */
export function parseReservationFilters(query: Pick<ParamMap, 'get'>): ReservationFilters {
  const from = query.get('from');
  const to = query.get('to');
  const page = Number(query.get('page'));
  return {
    propertyId: query.get('propertyId')?.trim() || null,
    status: oneOf(RESERVATION_STATUSES, query.get('status')),
    kind: oneOf(RESERVATION_KINDS, query.get('kind')),
    source: oneOf(RESERVATION_SOURCES, query.get('source')),
    channel: oneOf(BOOKING_CHANNELS, query.get('channel')) as BookingChannel | null,
    from: isIsoDate(from) ? from : null,
    to: isIsoDate(to) ? to : null,
    search: (query.get('search') ?? '').trim().slice(0, SEARCH_MAX_LENGTH),
    sort: query.get('sort') === '-checkIn' ? '-checkIn' : 'checkIn',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Query params for the URL; defaults become `null` so they disappear from it. */
export function filtersToQueryParams(filters: ReservationFilters): Params {
  return {
    propertyId: filters.propertyId,
    status: filters.status,
    kind: filters.kind,
    source: filters.source,
    channel: filters.channel,
    from: filters.from,
    to: filters.to,
    search: filters.search || null,
    sort: filters.sort === DEFAULT_FILTERS.sort ? null : filters.sort,
    page: filters.page > 1 ? filters.page : null,
  };
}

/** The end of the range must come after its start (the API rejects it otherwise). */
export function dateRangeError(filters: Pick<ReservationFilters, 'from' | 'to'>): string | null {
  return filters.from && filters.to && filters.to <= filters.from
    ? 'The end date must be after the start date.'
    : null;
}

/** The API query for the filters; an invalid end date is left out until it is fixed. */
export function filtersToListQuery(filters: ReservationFilters): ReservationListQuery {
  const query: ReservationListQuery = {
    page: filters.page,
    pageSize: DEFAULT_PAGE_SIZE,
    sort: filters.sort,
  };
  if (filters.propertyId) query.propertyId = filters.propertyId;
  if (filters.status) query.status = filters.status;
  if (filters.kind) query.kind = filters.kind;
  if (filters.source) query.source = filters.source;
  if (filters.channel) query.channel = filters.channel;
  if (filters.from) query.from = filters.from;
  if (filters.to && !dateRangeError(filters)) query.to = filters.to;
  if (filters.search) query.search = filters.search;
  return query;
}

/** True when anything narrows the list (sorting and paging do not). */
export function hasActiveFilters(filters: ReservationFilters): boolean {
  return (
    !!filters.propertyId ||
    !!filters.status ||
    !!filters.kind ||
    !!filters.source ||
    !!filters.channel ||
    !!filters.from ||
    !!filters.to ||
    !!filters.search
  );
}

/**
 * Applies a change. Any change other than the page itself returns to the
 * first page, so a narrower filter never lands on an empty page.
 */
export function updateFilters(
  filters: ReservationFilters,
  patch: Partial<ReservationFilters>,
): ReservationFilters {
  const next = { ...filters, ...patch };
  return 'page' in patch ? next : { ...next, page: 1 };
}

/** Removes every filter but keeps the sort order. */
export function clearFilters(filters: ReservationFilters): ReservationFilters {
  return { ...DEFAULT_FILTERS, sort: filters.sort };
}

export function sameFilters(a: ReservationFilters, b: ReservationFilters): boolean {
  return (Object.keys(a) as (keyof ReservationFilters)[]).every((key) => a[key] === b[key]);
}
