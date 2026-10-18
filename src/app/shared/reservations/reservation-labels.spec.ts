import {
  canReclassify,
  conflictCounterpart,
  entryName,
  entryTitle,
  sourceLabel,
  spokenDateRange,
} from './reservation-labels';
import { reservationStatusMeta } from './reservation-status-badge';

describe('entry labels', () => {
  it('names reservations by platform and blocks by reason or platform', () => {
    expect(entryTitle({ kind: 'reservation', channel: 'airbnb', blockReason: null })).toBe(
      'Airbnb reservation',
    );
    expect(entryTitle({ kind: 'block', channel: 'booking_com', blockReason: null })).toBe(
      'Blocked on Booking.com',
    );
    expect(entryTitle({ kind: 'block', channel: null, blockReason: 'maintenance' })).toBe(
      'Maintenance',
    );
    expect(entryTitle({ kind: 'block', channel: null, blockReason: 'other' })).toBe(
      'Blocked dates',
    );
  });

  it('prefers the guest name for reservations', () => {
    const entry = { kind: 'reservation' as const, channel: 'vrbo' as const, blockReason: null };
    expect(entryName({ ...entry, guestName: 'Maria Lopez' })).toBe('Maria Lopez');
    expect(entryName({ ...entry, guestName: '  ' })).toBe('Vrbo reservation');
  });

  it('describes the source', () => {
    expect(sourceLabel({ source: 'ical', channel: 'airbnb' })).toBe('Imported · Airbnb');
    expect(sourceLabel({ source: 'manual', channel: 'direct' })).toBe('Manual');
    expect(sourceLabel({ source: 'demo', channel: 'vrbo' })).toBe('Demo');
  });

  it('offers booking/closure classification only for imported date-only platforms', () => {
    expect(canReclassify({ source: 'ical', channel: 'booking_com' })).toBe(true);
    expect(canReclassify({ source: 'demo', channel: 'agoda' })).toBe(true);
    expect(canReclassify({ source: 'ical', channel: 'airbnb' })).toBe(false);
    expect(canReclassify({ source: 'manual', channel: 'booking_com' })).toBe(false);
  });

  it('spells out date ranges for screen readers', () => {
    expect(spokenDateRange('2026-11-12', '2026-11-15')).toBe('12 to 15 November');
    expect(spokenDateRange('2026-11-28', '2026-12-02')).toBe('28 November to 2 December');
    expect(spokenDateRange('2026-12-30', '2027-01-02')).toBe('30 December 2026 to 2 January 2027');
  });

  it('finds the other side of a conflict', () => {
    const conflict = {
      reservationIds: ['a', 'b'] as [string, string],
      channels: ['airbnb', null] as ['airbnb', null],
    };
    expect(conflictCounterpart(conflict, 'a')).toEqual({ id: 'b', channel: null });
    expect(conflictCounterpart(conflict, 'b')).toEqual({ id: 'a', channel: 'airbnb' });
  });
});

describe('reservationStatusMeta', () => {
  it('reads blocks as blocked and tentative holds as such', () => {
    expect(reservationStatusMeta('confirmed', 'reservation')).toEqual({
      label: 'Confirmed',
      tone: 'success',
    });
    expect(reservationStatusMeta('confirmed', 'block')).toEqual({
      label: 'Blocked',
      tone: 'neutral',
    });
    expect(reservationStatusMeta('tentative', 'block').label).toBe('Tentative hold');
    expect(reservationStatusMeta('cancelled', 'reservation').label).toBe('Cancelled');
  });
});
