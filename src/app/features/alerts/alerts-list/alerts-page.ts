import {
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  resource,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  type Alert,
  ALERT_SEVERITIES,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type Paginated,
} from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { AlertsApi } from '../../../core/data/insights-api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { SEVERITY_META } from '../../../shared/alerts/alert-severity';
import { indexProperties, loadAllProperties } from '../../../shared/properties/property-directory';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { EmptyState } from '../../../ui/empty-state';
import { Field } from '../../../ui/field';
import { SelectInput } from '../../../ui/form-controls';
import { injectNow } from '../../../ui/format/now';
import { Pagination } from '../../../ui/pagination';
import { Skeleton } from '../../../ui/skeleton';
import { ToastService } from '../../../ui/toast';
import {
  ALERT_STATUS_FILTER_LABELS,
  ALERT_STATUS_FILTERS,
  type AlertStatusFilter,
  groupBySeverity,
  mergeAlerts,
  parseAlertStatusFilter,
  parseSeverity,
  statusesFor,
} from './alert-grouping';
import { AlertItem } from './alert-item';

interface AlertPage {
  items: Alert[];
  /** Pagination of a single-status view; `null` for the merged "Active" view. */
  page: Paginated<Alert> | null;
  /** True when the merged view hit the page-size cap of one of its queries. */
  truncated: boolean;
}

/** Alerts that need a look (open and acknowledged) and those that cleared, by severity. */
@Component({
  selector: 'app-alerts-page',
  imports: [AlertItem, Button, Callout, Card, EmptyState, Field, Pagination, SelectInput, Skeleton],
  templateUrl: './alerts-page.html',
})
export class AlertsPage {
  private readonly api = inject(AlertsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  /** Query params. */
  readonly status = input<string>();
  readonly severity = input<string>();
  readonly page = input(1, { transform: (value: unknown) => numberAttribute(value, 1) });

  protected readonly now = injectNow();
  protected readonly orgId = this.org.orgId;
  protected readonly canManage = computed(() => this.org.can('alerts:manage'));
  protected readonly filters = ALERT_STATUS_FILTERS;
  protected readonly filterLabels = ALERT_STATUS_FILTER_LABELS;
  protected readonly severities = ALERT_SEVERITIES;
  protected readonly severityMeta = SEVERITY_META;
  protected readonly statusFilter = computed(() => parseAlertStatusFilter(this.status()));
  protected readonly severityFilter = computed(() => parseSeverity(this.severity()));
  protected readonly acknowledging = signal<string | null>(null);

  protected readonly alerts = resource({
    params: () => {
      const orgId = this.org.orgId();
      if (!orgId) return undefined;
      return {
        orgId,
        filter: this.statusFilter(),
        severity: this.severityFilter() ?? undefined,
        page: Math.max(1, Math.trunc(this.page())),
      };
    },
    loader: async ({ params }): Promise<AlertPage> => {
      const statuses = statusesFor(params.filter);
      if (statuses.length > 1) {
        const pages = await Promise.all(
          statuses.map((status) =>
            this.api.list(params.orgId, {
              status,
              severity: params.severity,
              pageSize: MAX_PAGE_SIZE,
            }),
          ),
        );
        return {
          items: mergeAlerts(...pages.map((p) => p.items)),
          page: null,
          truncated: pages.some((p) => p.total > p.items.length),
        };
      }
      const page = await this.api.list(params.orgId, {
        status: statuses[0],
        severity: params.severity,
        page: params.page,
        pageSize: DEFAULT_PAGE_SIZE,
      });
      return { items: page.items, page, truncated: false };
    },
  });
  private readonly properties = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId } : undefined;
    },
    loader: ({ params }) =>
      loadAllProperties(this.propertiesApi, params.orgId, { includeArchived: true }),
  });

  protected readonly data = computed(() => (this.alerts.hasValue() ? this.alerts.value() : null));
  protected readonly groups = computed(() => groupBySeverity(this.data()?.items ?? []));
  protected readonly emptyText = computed(() => {
    const severity = this.severityFilter();
    const status = ALERT_STATUS_FILTER_LABELS[this.statusFilter()].toLowerCase();
    return severity
      ? `No ${status} ${SEVERITY_META[severity].label.toLowerCase()} alerts.`
      : `No ${status} alerts.`;
  });
  protected readonly errorMessage = computed(() => {
    const error = this.alerts.error();
    return error ? toApiError(error).message : null;
  });
  private readonly propertyIndex = computed(() =>
    indexProperties(this.properties.hasValue() ? this.properties.value() : []),
  );

  protected propertyName(alert: Alert): string | null {
    return alert.propertyId ? (this.propertyIndex().get(alert.propertyId)?.name ?? null) : null;
  }

  protected setFilter(filter: AlertStatusFilter): void {
    this.navigate({ status: filter === 'active' ? null : filter, page: null });
  }

  protected setSeverity(event: Event): void {
    const severity = parseSeverity((event.target as HTMLSelectElement).value);
    this.navigate({ severity, page: null });
  }

  protected clearFilters(): void {
    this.navigate({ status: null, severity: null, page: null });
  }

  protected goToPage(page: number): void {
    this.navigate({ page: page > 1 ? page : null });
  }

  protected async acknowledge(alert: Alert): Promise<void> {
    const orgId = this.org.orgId();
    if (!orgId || this.acknowledging()) return;
    this.acknowledging.set(alert.id);
    try {
      const updated = await this.api.acknowledge(orgId, alert.id);
      const filter = this.statusFilter();
      this.alerts.update((current) => {
        if (!current) return current;
        const keep = filter === 'active' || statusesFor(filter).includes(updated.status);
        const items = keep
          ? current.items.map((item) => (item.id === updated.id ? updated : item))
          : current.items.filter((item) => item.id !== updated.id);
        return { ...current, items };
      });
      this.toasts.success('Alert acknowledged', {
        message: 'It stays active until the cause is fixed, then resolves by itself.',
      });
    } catch (error) {
      this.toasts.error('Could not acknowledge the alert', { message: toApiError(error).message });
    } finally {
      this.acknowledging.set(null);
    }
  }

  private navigate(queryParams: Record<string, string | number | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}
