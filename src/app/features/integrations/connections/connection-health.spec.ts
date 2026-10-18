import type { ChannelConnection, ConnectionHealth } from '@stayledger/contracts';
import {
  byUrgency,
  filterCount,
  healthGroup,
  matchesHealthFilter,
  parseHealthFilter,
  summarizeHealth,
} from './connection-health';

const HEALTHS: ConnectionHealth[] = [
  'healthy',
  'paused',
  'failing',
  'pending',
  'stale',
  'suspicious',
];

function connection(
  health: ConnectionHealth,
  channel: ChannelConnection['channel'] = 'airbnb',
): Pick<ChannelConnection, 'health' | 'channel'> {
  return { health, channel };
}

describe('connection health', () => {
  it('puts failing, stale and suspicious calendars under "needs attention"', () => {
    expect(healthGroup('failing')).toBe('attention');
    expect(healthGroup('stale')).toBe('attention');
    expect(healthGroup('suspicious')).toBe('attention');
    expect(healthGroup('healthy')).toBe('healthy');
    expect(healthGroup('pending')).toBe('pending');
    expect(healthGroup('paused')).toBe('paused');
  });

  it('filters by group, with "all" also showing calendars waiting for a first sync', () => {
    const all = HEALTHS.map((health) => connection(health));
    expect(all.filter((c) => matchesHealthFilter(c, 'all'))).toHaveLength(6);
    expect(all.filter((c) => matchesHealthFilter(c, 'attention')).map((c) => c.health)).toEqual([
      'failing',
      'stale',
      'suspicious',
    ]);
    expect(all.filter((c) => matchesHealthFilter(c, 'healthy')).map((c) => c.health)).toEqual([
      'healthy',
    ]);
    expect(all.filter((c) => matchesHealthFilter(c, 'paused')).map((c) => c.health)).toEqual([
      'paused',
    ]);
  });

  it('counts each group for the summary and the filter labels', () => {
    const summary = summarizeHealth(
      ['healthy', 'healthy', 'failing', 'stale', 'pending', 'paused'].map((h) =>
        connection(h as ConnectionHealth),
      ),
    );
    expect(summary).toEqual({ total: 6, attention: 2, healthy: 2, pending: 1, paused: 1 });
    expect(filterCount(summary, 'all')).toBe(6);
    expect(filterCount(summary, 'attention')).toBe(2);
    expect(summarizeHealth([])).toEqual({
      total: 0,
      attention: 0,
      healthy: 0,
      pending: 0,
      paused: 0,
    });
  });

  it('reads the filter from the URL, falling back to "all"', () => {
    expect(parseHealthFilter('attention')).toBe('attention');
    expect(parseHealthFilter('paused')).toBe('paused');
    expect(parseHealthFilter('broken')).toBe('all');
    expect(parseHealthFilter(undefined)).toBe('all');
    expect(parseHealthFilter(null)).toBe('all');
  });

  it('sorts the most urgent first, then by property name and platform', () => {
    const rows = [
      { name: 'Beach House', connection: connection('healthy') },
      { name: 'Canal 2B', connection: connection('paused') },
      { name: 'Attic', connection: connection('stale') },
      { name: 'Canal 2B', connection: connection('failing', 'vrbo') },
      { name: 'Attic', connection: connection('failing', 'booking_com') },
      { name: 'Attic', connection: connection('failing', 'airbnb') },
    ];
    const sorted = byUrgency(rows, (row) => row.name).map(
      (row) => `${row.connection.health}:${row.name}:${row.connection.channel}`,
    );
    expect(sorted).toEqual([
      'failing:Attic:airbnb',
      'failing:Attic:booking_com',
      'failing:Canal 2B:vrbo',
      'stale:Attic:airbnb',
      'healthy:Beach House:airbnb',
      'paused:Canal 2B:airbnb',
    ]);
    expect(rows[0]?.name).toBe('Beach House');
  });
});
