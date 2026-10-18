import {
  BLOCK_REASON_LABELS,
  type BookingChannel,
  channelName,
  type Conflict,
  type ConflictType,
  DATE_ONLY_CHANNELS,
  type IsoDate,
  type Reservation,
} from '@stayledger/contracts';
import { UI_LOCALE } from '../../ui/format/locale';

type EntryKind = Pick<Reservation, 'kind' | 'channel' | 'blockReason'>;

/**
 * What an entry is, in a few words: "Airbnb reservation", "Direct
 * reservation", "Blocked on Booking.com", "Owner stay", "Blocked dates".
 */
export function entryTitle(entry: EntryKind): string {
  if (entry.kind === 'reservation') {
    return entry.channel ? `${channelName(entry.channel)} reservation` : 'Reservation';
  }
  if (entry.channel && entry.channel !== 'direct') {
    return `Blocked on ${channelName(entry.channel)}`;
  }
  const reason = entry.blockReason;
  return reason && reason !== 'other' ? BLOCK_REASON_LABELS[reason] : 'Blocked dates';
}

/** The guest's name for reservations that have one, otherwise the entry's title. */
export function entryName(entry: EntryKind & Pick<Reservation, 'guestName'>): string {
  return (entry.kind === 'reservation' && entry.guestName?.trim()) || entryTitle(entry);
}

/** Imported and demo entries mirror a platform calendar; only manual entries are fully ours. */
export function isImported(entry: Pick<Reservation, 'source'>): boolean {
  return entry.source !== 'manual';
}

/**
 * Imported entries from platforms whose feeds only publish unavailable dates
 * (Booking.com, Agoda, …) can be reclassified by a member as a booking or a
 * closure.
 */
export function canReclassify(entry: Pick<Reservation, 'source' | 'channel'>): boolean {
  return (
    isImported(entry) &&
    entry.channel !== null &&
    (DATE_ONLY_CHANNELS as readonly string[]).includes(entry.channel)
  );
}

/** "Imported · Airbnb", "Manual", "Demo". */
export function sourceLabel(entry: Pick<Reservation, 'source' | 'channel'>): string {
  switch (entry.source) {
    case 'manual':
      return 'Manual';
    case 'demo':
      return 'Demo';
    case 'ical':
      return entry.channel ? `Imported · ${channelName(entry.channel)}` : 'Imported';
  }
}

/** Short phrase for screen-reader labels: "imported", "manual entry", "demo data". */
export function sourcePhrase(entry: Pick<Reservation, 'source'>): string {
  switch (entry.source) {
    case 'manual':
      return 'manual entry';
    case 'demo':
      return 'demo data';
    case 'ical':
      return 'imported';
  }
}

const longMonth = new Intl.DateTimeFormat(UI_LOCALE, { month: 'long', timeZone: 'UTC' });

function spokenParts(date: IsoDate): { day: number; month: string; year: number } {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return { day, month: longMonth.format(new Date(Date.UTC(year, month - 1, day))), year };
}

/**
 * A stay spelled out for screen readers, without abbreviations:
 * "12 to 15 November", "28 November to 2 December",
 * "30 December 2026 to 2 January 2027". `end` is the departure day.
 */
export function spokenDateRange(start: IsoDate, end: IsoDate): string {
  const a = spokenParts(start);
  const b = spokenParts(end);
  if (a.year !== b.year) return `${a.day} ${a.month} ${a.year} to ${b.day} ${b.month} ${b.year}`;
  if (a.month !== b.month) return `${a.day} ${a.month} to ${b.day} ${b.month}`;
  return `${a.day} to ${b.day} ${b.month}`;
}

const CONFLICT_TYPE_LABELS: Readonly<Record<ConflictType, string>> = {
  double_booking: 'Double booking',
  reservation_overlaps_block: 'Reservation overlaps a block',
};

/** "Double booking", "Reservation overlaps a block": the one name for each conflict type. */
export function conflictTypeLabel(type: ConflictType): string {
  return CONFLICT_TYPE_LABELS[type];
}

/** The other entry in a conflict, seen from `reservationId`. */
export function conflictCounterpart(
  conflict: Pick<Conflict, 'reservationIds' | 'channels'>,
  reservationId: string,
): { id: string; channel: BookingChannel | null } {
  const index = conflict.reservationIds[0] === reservationId ? 1 : 0;
  return { id: conflict.reservationIds[index], channel: conflict.channels[index] };
}
