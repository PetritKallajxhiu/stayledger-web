import type { ChannelConnection, ConnectionHealth } from '@stayledger/contracts';

export const HEALTH_FILTERS = ['all', 'attention', 'healthy', 'paused'] as const;
export type HealthFilter = (typeof HEALTH_FILTERS)[number];

export const HEALTH_FILTER_LABELS: Readonly<Record<HealthFilter, string>> = {
  all: 'All',
  attention: 'Needs attention',
  healthy: 'Healthy',
  paused: 'Paused',
};

/** Where each health state belongs in the summary and filters. */
export type HealthGroup = 'attention' | 'healthy' | 'pending' | 'paused';

const GROUPS: Readonly<Record<ConnectionHealth, HealthGroup>> = {
  failing: 'attention',
  suspicious: 'attention',
  stale: 'attention',
  pending: 'pending',
  healthy: 'healthy',
  paused: 'paused',
};

/** Most urgent first: what a host should look at before anything else. */
const URGENCY: Readonly<Record<ConnectionHealth, number>> = {
  failing: 0,
  suspicious: 1,
  stale: 2,
  pending: 3,
  healthy: 4,
  paused: 5,
};

export function healthGroup(health: ConnectionHealth): HealthGroup {
  return GROUPS[health];
}

/** Unknown or missing query values fall back to "all". */
export function parseHealthFilter(value: string | null | undefined): HealthFilter {
  return (HEALTH_FILTERS as readonly string[]).includes(value ?? '')
    ? (value as HealthFilter)
    : 'all';
}

/** "All" shows everything, including calendars still waiting for their first sync. */
export function matchesHealthFilter(
  connection: Pick<ChannelConnection, 'health'>,
  filter: HealthFilter,
): boolean {
  return filter === 'all' || healthGroup(connection.health) === filter;
}

export interface HealthSummary {
  total: number;
  attention: number;
  healthy: number;
  pending: number;
  paused: number;
}

export function summarizeHealth(
  connections: readonly Pick<ChannelConnection, 'health'>[],
): HealthSummary {
  const summary: HealthSummary = { total: 0, attention: 0, healthy: 0, pending: 0, paused: 0 };
  for (const { health } of connections) {
    summary.total += 1;
    summary[healthGroup(health)] += 1;
  }
  return summary;
}

/** Count shown next to each filter option. */
export function filterCount(summary: HealthSummary, filter: HealthFilter): number {
  return filter === 'all' ? summary.total : summary[filter];
}

/** Sorts by urgency, then by the given label (property name), then platform. */
export function byUrgency<T extends { connection: Pick<ChannelConnection, 'health' | 'channel'> }>(
  rows: readonly T[],
  label: (row: T) => string,
): T[] {
  return [...rows].sort(
    (a, b) =>
      URGENCY[a.connection.health] - URGENCY[b.connection.health] ||
      label(a).localeCompare(label(b)) ||
      a.connection.channel.localeCompare(b.connection.channel),
  );
}
