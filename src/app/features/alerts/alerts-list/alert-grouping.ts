import {
  type Alert,
  ALERT_SEVERITIES,
  type AlertSeverity,
  type AlertStatus,
} from '@stayledger/contracts';
import { SEVERITY_META } from '../../../shared/alerts/alert-severity';

/** "Active" = open + acknowledged: everything whose condition still holds. */
export const ALERT_STATUS_FILTERS = ['active', 'open', 'acknowledged', 'resolved'] as const;
export type AlertStatusFilter = (typeof ALERT_STATUS_FILTERS)[number];

export const ALERT_STATUS_FILTER_LABELS: Readonly<Record<AlertStatusFilter, string>> = {
  active: 'Active',
  open: 'Open',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
};

export function parseAlertStatusFilter(value: string | null | undefined): AlertStatusFilter {
  return (ALERT_STATUS_FILTERS as readonly string[]).includes(value ?? '')
    ? (value as AlertStatusFilter)
    : 'active';
}

export function parseSeverity(value: string | null | undefined): AlertSeverity | null {
  return (ALERT_SEVERITIES as readonly string[]).includes(value ?? '')
    ? (value as AlertSeverity)
    : null;
}

/** API statuses behind a filter: "active" needs two queries, the others one. */
export function statusesFor(filter: AlertStatusFilter): AlertStatus[] {
  return filter === 'active' ? ['open', 'acknowledged'] : [filter];
}

const SEVERITY_RANK: Readonly<Record<AlertSeverity, number>> = { critical: 0, warning: 1, info: 2 };

/** Most severe first, newest first within a severity. */
export function compareAlerts(a: Alert, b: Alert): number {
  return (
    SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || b.createdAt.localeCompare(a.createdAt)
  );
}

/** Open and acknowledged alerts as one list, without duplicates, in display order. */
export function mergeAlerts(...lists: readonly (readonly Alert[])[]): Alert[] {
  const byId = new Map<string, Alert>();
  for (const list of lists) for (const alert of list) byId.set(alert.id, alert);
  return [...byId.values()].sort(compareAlerts);
}

export interface AlertGroup {
  severity: AlertSeverity;
  label: string;
  alerts: Alert[];
}

/** Alerts grouped under Critical, Warning and Info, leaving out empty groups. */
export function groupBySeverity(alerts: readonly Alert[]): AlertGroup[] {
  return ALERT_SEVERITIES.map((severity) => ({
    severity,
    label: SEVERITY_META[severity].label,
    alerts: alerts
      .filter((alert) => alert.severity === severity)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  })).filter((group) => group.alerts.length > 0);
}

export interface AlertAction {
  label: string;
  /** Path segments under /app/:orgId. */
  path: string[];
  queryParams?: Record<string, string>;
}

/** Where to go to deal with an alert, or `null` when it has no place to act on. */
export function alertAction(alert: Pick<Alert, 'type' | 'propertyId'>): AlertAction | null {
  const propertyId = alert.propertyId;
  switch (alert.type) {
    case 'double_booking':
    case 'reservation_overlaps_block':
      return {
        label: 'Review conflict',
        path: ['alerts', 'conflicts'],
        ...(propertyId ? { queryParams: { propertyId } } : {}),
      };
    case 'feed_failing':
    case 'feed_suspicious':
      return propertyId
        ? { label: 'Check calendars', path: ['properties', propertyId, 'calendars'] }
        : null;
    case 'cap_approaching':
    case 'cap_reached':
    case 'registration_missing':
      return propertyId
        ? { label: 'Open compliance', path: ['properties', propertyId, 'compliance'] }
        : null;
  }
}
