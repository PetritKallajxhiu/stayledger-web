import type { Alert, AlertSeverity, AlertStatus } from '@stayledger/contracts';
import {
  alertAction,
  groupBySeverity,
  mergeAlerts,
  parseAlertStatusFilter,
  parseSeverity,
  statusesFor,
} from './alert-grouping';

function alert(
  id: string,
  severity: AlertSeverity,
  createdAt: string,
  status: AlertStatus = 'open',
): Alert {
  return {
    id,
    type: 'feed_failing',
    severity,
    status,
    title: `Alert ${id}`,
    message: '',
    propertyId: 'p1',
    connectionId: null,
    conflictId: null,
    acknowledgedBy: null,
    createdAt,
    updatedAt: createdAt,
    resolvedAt: null,
  };
}

describe('alert grouping', () => {
  it('shows open and acknowledged alerts together as "Active" by default', () => {
    expect(parseAlertStatusFilter(undefined)).toBe('active');
    expect(parseAlertStatusFilter('nonsense')).toBe('active');
    expect(parseAlertStatusFilter('resolved')).toBe('resolved');
    expect(statusesFor('active')).toEqual(['open', 'acknowledged']);
    expect(statusesFor('resolved')).toEqual(['resolved']);
    expect(parseSeverity('critical')).toBe('critical');
    expect(parseSeverity('')).toBeNull();
  });

  it('merges the two active queries without duplicates, most severe and newest first', () => {
    const open = [
      alert('a', 'warning', '2026-10-17T10:00:00Z'),
      alert('b', 'critical', '2026-10-10T10:00:00Z'),
    ];
    const acknowledged = [
      alert('c', 'critical', '2026-10-15T10:00:00Z', 'acknowledged'),
      alert('a', 'warning', '2026-10-17T10:00:00Z', 'acknowledged'),
    ];
    const merged = mergeAlerts(open, acknowledged);
    expect(merged.map((a) => a.id)).toEqual(['c', 'b', 'a']);
    expect(merged.find((a) => a.id === 'a')?.status).toBe('acknowledged');
  });

  it('groups by severity in a fixed order and leaves out empty groups', () => {
    const groups = groupBySeverity([
      alert('w1', 'warning', '2026-10-01T10:00:00Z'),
      alert('c1', 'critical', '2026-10-02T10:00:00Z'),
      alert('w2', 'warning', '2026-10-03T10:00:00Z'),
    ]);
    expect(groups.map((g) => [g.label, g.alerts.map((a) => a.id)])).toEqual([
      ['Critical', ['c1']],
      ['Warning', ['w2', 'w1']],
    ]);
    expect(groupBySeverity([])).toEqual([]);
  });

  it('links each alert type to the place where it can be fixed', () => {
    expect(alertAction({ type: 'double_booking', propertyId: 'p1' })).toEqual({
      label: 'Review conflict',
      path: ['alerts', 'conflicts'],
      queryParams: { propertyId: 'p1' },
    });
    expect(alertAction({ type: 'feed_failing', propertyId: 'p1' })?.path).toEqual([
      'properties',
      'p1',
      'calendars',
    ]);
    expect(alertAction({ type: 'cap_reached', propertyId: 'p1' })?.path).toEqual([
      'properties',
      'p1',
      'compliance',
    ]);
    expect(alertAction({ type: 'feed_suspicious', propertyId: null })).toBeNull();
  });
});
