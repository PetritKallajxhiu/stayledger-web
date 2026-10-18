import type { CalendarProperty, Conflict, Reservation } from '@stayledger/contracts';
import {
  agendaGroups,
  assignLanes,
  barAriaLabel,
  barLabel,
  buildTimelineRows,
  formatDayHeading,
  monthSpans,
  placeRange,
  windowDays,
} from './calendar-layout';

function entry(overrides: Partial<Reservation> & Pick<Reservation, 'id'>): Reservation {
  return {
    propertyId: 'p1',
    kind: 'reservation',
    status: 'confirmed',
    source: 'ical',
    channel: 'airbnb',
    checkIn: '2026-11-12',
    checkOut: '2026-11-15',
    nights: 3,
    guestName: null,
    guestCount: null,
    externalRef: null,
    feedSummary: 'Reserved',
    notes: null,
    blockReason: null,
    connectionId: 'c1',
    cancelledAt: null,
    cancellationReason: null,
    firstSeenAt: '2026-10-01T10:00:00.000Z',
    lastSeenAt: '2026-10-18T10:00:00.000Z',
    openConflictIds: [],
    classifiedByMember: false,
    echo: false,
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-18T10:00:00.000Z',
    ...overrides,
  };
}

const property: CalendarProperty = {
  id: 'p1',
  name: 'Canal House Loft',
  nickname: 'Canal 2B',
  color: '#0F766E',
  timezone: 'Europe/Amsterdam',
};

describe('windowDays', () => {
  it('lists each day with weekday, weekend and today flags, across a month boundary', () => {
    const days = windowDays('2026-10-30', 4, '2026-10-31');
    expect(days.map((d) => d.date)).toEqual([
      '2026-10-30',
      '2026-10-31',
      '2026-11-01',
      '2026-11-02',
    ]);
    expect(days.map((d) => d.weekdayInitial)).toEqual(['F', 'S', 'S', 'M']);
    expect(days.map((d) => d.isWeekend)).toEqual([false, true, true, false]);
    expect(days.map((d) => d.isToday)).toEqual([false, true, false, false]);
    expect(days.map((d) => d.isMonthStart)).toEqual([false, false, true, false]);
    expect(days[2]).toMatchObject({ index: 2, dayOfMonth: 1, weekdayName: 'Sunday' });
  });

  it('is unaffected by daylight-saving changes', () => {
    const days = windowDays('2026-10-24', 3, '2026-10-24');
    expect(days.map((d) => d.date)).toEqual(['2026-10-24', '2026-10-25', '2026-10-26']);
  });
});

describe('monthSpans', () => {
  it('groups consecutive days per month', () => {
    const spans = monthSpans(windowDays('2026-10-30', 35, '2026-10-30'));
    expect(spans.map(({ key, startIndex, span }) => ({ key, startIndex, span }))).toEqual([
      { key: '2026-10', startIndex: 0, span: 2 },
      { key: '2026-11', startIndex: 2, span: 30 },
      { key: '2026-12', startIndex: 32, span: 3 },
    ]);
    expect(spans[1]).toMatchObject({ label: 'November 2026', shortLabel: 'Nov' });
  });
});

describe('placeRange', () => {
  const start = '2026-11-10';

  it('starts mid check-in day and ends mid check-out day (half-day offsets)', () => {
    // Day 2 (12 Nov) afternoon = line 6; day 5 (15 Nov) morning ends at line 12.
    expect(placeRange({ start: '2026-11-12', end: '2026-11-15' }, start, 14)).toEqual({
      startLine: 6,
      endLine: 12,
      clippedStart: false,
      clippedEnd: false,
    });
  });

  it('places a night on the first day from its afternoon to the next morning', () => {
    expect(placeRange({ start: '2026-11-10', end: '2026-11-11' }, start, 14)).toEqual({
      startLine: 2,
      endLine: 4,
      clippedStart: false,
      clippedEnd: false,
    });
  });

  it('clips stays that started before the window', () => {
    expect(placeRange({ start: '2026-11-08', end: '2026-11-12' }, start, 14)).toEqual({
      startLine: 1,
      endLine: 6,
      clippedStart: true,
      clippedEnd: false,
    });
  });

  it('shows only the final morning of a stay that checks out on the first day', () => {
    expect(placeRange({ start: '2026-11-07', end: '2026-11-10' }, start, 14)).toEqual({
      startLine: 1,
      endLine: 2,
      clippedStart: true,
      clippedEnd: false,
    });
  });

  it('clips stays that continue after the window, including a check-out on the next day', () => {
    // 14 days: last line is 29 (right edge of 23 Nov).
    expect(placeRange({ start: '2026-11-22', end: '2026-11-24' }, start, 14)).toEqual({
      startLine: 26,
      endLine: 29,
      clippedStart: false,
      clippedEnd: true,
    });
    expect(placeRange({ start: '2026-11-21', end: '2026-11-23' }, start, 14)?.clippedEnd).toBe(
      false,
    );
  });

  it('clips both ends of a stay longer than the window', () => {
    expect(placeRange({ start: '2026-11-01', end: '2026-12-31' }, start, 14)).toEqual({
      startLine: 1,
      endLine: 29,
      clippedStart: true,
      clippedEnd: true,
    });
  });

  it('returns null for ranges outside the window', () => {
    expect(placeRange({ start: '2026-11-01', end: '2026-11-09' }, start, 14)).toBeNull();
    expect(placeRange({ start: '2026-11-24', end: '2026-11-27' }, start, 14)).toBeNull();
  });
});

describe('assignLanes', () => {
  it('keeps back-to-back stays (turnover day) in one lane', () => {
    const result = assignLanes([
      { id: 'a', checkIn: '2026-11-10', checkOut: '2026-11-12' },
      { id: 'b', checkIn: '2026-11-12', checkOut: '2026-11-14' },
      { id: 'c', checkIn: '2026-11-14', checkOut: '2026-11-15' },
    ]);
    expect(result.laneCount).toBe(1);
    expect([...result.laneOf.values()]).toEqual([0, 0, 0]);
  });

  it('moves overlapping stays to another lane so nothing hides', () => {
    const result = assignLanes([
      { id: 'b', checkIn: '2026-11-11', checkOut: '2026-11-13' },
      { id: 'a', checkIn: '2026-11-10', checkOut: '2026-11-14' },
      { id: 'c', checkIn: '2026-11-14', checkOut: '2026-11-16' },
      { id: 'd', checkIn: '2026-11-13', checkOut: '2026-11-15' },
    ]);
    expect(result.laneOf.get('a')).toBe(0);
    expect(result.laneOf.get('b')).toBe(1);
    expect(result.laneOf.get('d')).toBe(1);
    expect(result.laneOf.get('c')).toBe(0);
    expect(result.laneCount).toBe(2);
  });

  it('uses three lanes for a triple overlap and reuses freed lanes', () => {
    const result = assignLanes([
      { id: 'a', checkIn: '2026-11-10', checkOut: '2026-11-15' },
      { id: 'b', checkIn: '2026-11-11', checkOut: '2026-11-13' },
      { id: 'c', checkIn: '2026-11-12', checkOut: '2026-11-14' },
      { id: 'd', checkIn: '2026-11-13', checkOut: '2026-11-14' },
    ]);
    expect(result.laneCount).toBe(3);
    expect(result.laneOf.get('d')).toBe(1);
  });

  it('puts the longer of two stays with the same check-in in the first lane', () => {
    const result = assignLanes([
      { id: 'short', checkIn: '2026-11-10', checkOut: '2026-11-11' },
      { id: 'long', checkIn: '2026-11-10', checkOut: '2026-11-20' },
    ]);
    expect(result.laneOf.get('long')).toBe(0);
    expect(result.laneOf.get('short')).toBe(1);
  });

  it('keeps one lane for an empty row', () => {
    expect(assignLanes([]).laneCount).toBe(1);
  });
});

describe('bar labels', () => {
  it('uses the guest name, else the platform, plus nights', () => {
    expect(barLabel(entry({ id: 'a', guestName: 'Maria Lopez' }))).toBe('Maria Lopez · 3 nights');
    expect(barLabel(entry({ id: 'a' }))).toBe('Airbnb · 3 nights');
    expect(
      barLabel(
        entry({ id: 'a', kind: 'block', channel: null, blockReason: 'owner_stay', nights: 1 }),
      ),
    ).toBe('Owner stay · 1 night');
  });

  it('describes the bar fully for assistive technology', () => {
    expect(barAriaLabel(entry({ id: 'a' }), 'Canal House Loft')).toBe(
      'Airbnb reservation, Canal House Loft, 12 to 15 November, 3 nights, imported',
    );
    expect(
      barAriaLabel(
        entry({
          id: 'a',
          source: 'manual',
          channel: 'direct',
          guestName: 'Maria Lopez',
          status: 'tentative',
          checkIn: '2026-11-29',
          checkOut: '2026-12-02',
          openConflictIds: ['x', 'y'],
        }),
        'Canal House Loft',
      ),
    ).toBe(
      'Direct reservation, guest Maria Lopez, Canal House Loft, 29 November to 2 December, 3 nights, manual entry, tentative, 2 conflicts',
    );
  });
});

describe('buildTimelineRows', () => {
  const conflict: Conflict = {
    id: 'k1',
    propertyId: 'p1',
    type: 'double_booking',
    severity: 'critical',
    status: 'open',
    reservationIds: ['a', 'b'],
    channels: ['airbnb', 'booking_com'],
    overlapStart: '2026-11-13',
    overlapEnd: '2026-11-14',
    nights: 1,
    detectedAt: '2026-10-18T10:00:00.000Z',
    resolvedAt: null,
  };

  it('builds one row per property with lanes, bars in keyboard order and conflict marks', () => {
    const rows = buildTimelineRows(
      {
        properties: [property, { ...property, id: 'p2', name: 'Shoreditch Loft', nickname: null }],
        entries: [
          entry({
            id: 'b',
            channel: 'booking_com',
            checkIn: '2026-11-13',
            checkOut: '2026-11-16',
            openConflictIds: ['k1'],
          }),
          entry({
            id: 'a',
            checkIn: '2026-11-12',
            checkOut: '2026-11-14',
            openConflictIds: ['k1'],
          }),
          entry({ id: 'old', checkIn: '2026-10-01', checkOut: '2026-10-05' }),
        ],
        conflicts: [conflict],
      },
      '2026-11-10',
      14,
    );
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    expect(first?.laneCount).toBe(2);
    expect(first?.bars.map((b) => [b.entry.id, b.lane])).toEqual([
      ['a', 0],
      ['b', 1],
    ]);
    expect(first?.bars[1]).toMatchObject({ color: '#2F6FDB', hasConflict: true });
    expect(first?.conflicts[0]?.placement).toMatchObject({ startLine: 8, endLine: 10 });
    expect(second).toMatchObject({ laneCount: 1, bars: [], conflicts: [] });
  });
});

describe('agendaGroups', () => {
  it('lists ongoing stays first, then groups by check-in day, skipping stays that ended', () => {
    const groups = agendaGroups(
      [
        entry({ id: 'c', checkIn: '2026-11-12', checkOut: '2026-11-13' }),
        entry({ id: 'ended', checkIn: '2026-11-07', checkOut: '2026-11-10' }),
        entry({ id: 'ongoing', checkIn: '2026-11-08', checkOut: '2026-11-11' }),
        entry({ id: 'b', checkIn: '2026-11-12', checkOut: '2026-11-15' }),
        entry({ id: 'late', checkIn: '2026-11-24', checkOut: '2026-11-26' }),
      ],
      '2026-11-10',
      14,
    );
    expect(groups.map((g) => [g.date, g.entries.map((e) => e.id)])).toEqual([
      [null, ['ongoing']],
      ['2026-11-12', ['c', 'b']],
    ]);
  });

  it('formats day headings', () => {
    expect(formatDayHeading('2026-10-19')).toBe('Monday 19 October');
  });
});

describe('platform copies (echoes)', () => {
  const copy = entry({
    id: 'copy',
    channel: 'booking_com',
    feedSummary: 'CLOSED - Not available',
    echo: true,
  });

  it('labels a copy as such, never as a guest stay', () => {
    expect(barLabel(copy)).toBe('Copy on Booking.com · 3 nights');
  });

  it('tells assistive technology it is not a separate stay', () => {
    expect(barAriaLabel(copy, 'Canal House Loft')).toContain(
      'copy of dates we published to this platform, not a separate stay',
    );
  });
});
