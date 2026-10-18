import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { type Property, todayIn } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { DashboardApi } from '../../core/data/insights-api';
import { OrganizationsApi } from '../../core/data/organizations-api';
import { PropertiesApi } from '../../core/data/properties-api';
import { OrgContext } from '../../core/org/org-context';
import { DemoDataActions } from '../../shared/demo/demo-data-actions';
import { indexProperties, loadAllProperties } from '../../shared/properties/property-directory';
import { openReservationForm } from '../../shared/reservations/reservation-form';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Card } from '../../ui/card';
import { DialogService } from '../../ui/dialog';
import { EmptyState } from '../../ui/empty-state';
import { injectNow } from '../../ui/format/now';
import { formatPercent } from '../../ui/format/numbers';
import { PageHeader } from '../../ui/page-header';
import { Stat } from '../../ui/stat';
import { DashboardActivityCard } from './dashboard-activity-card';
import { DashboardAttentionCard } from './dashboard-attention-card';
import { DashboardComplianceCard } from './dashboard-compliance-card';
import { essentialsProgress, greetingLine, hourIn, longDateIn } from './dashboard-format';
import { DashboardHealthCard } from './dashboard-health-card';
import { DashboardMovementsCard } from './dashboard-movements-card';
import { DashboardSkeleton } from './dashboard-skeleton';

const EMPTY_LOOKUP: ReadonlyMap<string, Property> = new Map();

/**
 * The workspace at a glance, in the workspace's time zone: who is in house,
 * who arrives, what needs attention, how the calendars are syncing and
 * where night caps stand. A brand-new workspace gets a starting point instead.
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    Button,
    Callout,
    Card,
    DashboardActivityCard,
    DashboardAttentionCard,
    DashboardComplianceCard,
    DashboardHealthCard,
    DashboardMovementsCard,
    DashboardSkeleton,
    EmptyState,
    NgIcon,
    PageHeader,
    RouterLink,
    Stat,
  ],
  templateUrl: './dashboard-page.html',
})
export class DashboardPage {
  private readonly org = inject(OrgContext);
  private readonly session = inject(SessionStore);
  private readonly dashboardApi = inject(DashboardApi);
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly dialogs = inject(DialogService);
  private readonly demo = inject(DemoDataActions);

  protected readonly now = injectNow();
  protected readonly orgId = computed(() => this.org.orgId() ?? '');
  protected readonly orgName = computed(() => this.org.organization()?.name ?? 'your workspace');
  protected readonly canWrite = computed(() => this.org.can('reservations:write'));
  protected readonly canAddProperty = computed(() => this.org.can('properties:write'));
  protected readonly canLoadDemo = computed(() => this.org.can('org:update'));
  private readonly timezone = computed(() => this.org.organization()?.timezone ?? 'UTC');
  protected readonly today = computed(() => todayIn(this.timezone(), this.now()));

  protected readonly heading = computed(() =>
    greetingLine(hourIn(this.timezone(), this.now()), this.session.user()?.name),
  );
  protected readonly description = computed(
    () => `${longDateIn(this.timezone(), this.now())} · ${this.orgName()}`,
  );

  protected readonly summary = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) => this.dashboardApi.summary(params),
  });
  private readonly onboarding = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) => this.orgsApi.onboarding(params),
  });
  private readonly properties = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: ({ params }) =>
      loadAllProperties(this.propertiesApi, params, { includeArchived: true }),
  });

  protected readonly data = computed(() => (this.summary.hasValue() ? this.summary.value() : null));
  protected readonly propertyLookup = computed(() =>
    this.properties.hasValue() ? indexProperties(this.properties.value()) : EMPTY_LOOKUP,
  );
  protected readonly isEmpty = computed(() => {
    const data = this.data();
    return !!data && data.properties.active === 0 && data.properties.archived === 0;
  });
  /** Progress through the essential setup steps, while they are incomplete. */
  protected readonly setup = computed(() => {
    if (!this.onboarding.hasValue()) return null;
    const status = this.onboarding.value();
    return status.essentialsComplete ? null : essentialsProgress(status);
  });
  protected readonly errorMessage = computed(() => {
    const error = this.summary.error();
    return error ? toApiError(error).message : null;
  });

  protected readonly stats = computed(() => {
    const d = this.data();
    if (!d) return [];
    const { critical, warning } = d.alerts;
    const ratio = d.occupancyNext30.ratio;
    return [
      {
        label: 'In house tonight',
        value: d.inHouseTonight,
        hint: d.inHouseTonight === 1 ? 'Stay that includes tonight' : 'Stays that include tonight',
      },
      {
        label: 'Arrivals, next 7 days',
        value: d.upcomingArrivals.length,
        hint: 'Including today',
      },
      {
        label: 'Occupancy, next 30 days',
        value: ratio === null ? '—' : formatPercent(ratio),
        hint: 'From your calendars; blocked dates excluded',
      },
      {
        label: 'Open alerts',
        value: critical + warning,
        hint: `${critical} critical · ${warning} ${warning === 1 ? 'warning' : 'warnings'}`,
      },
    ];
  });

  protected readonly emptyDescription = computed(() =>
    this.canLoadDemo()
      ? 'Add a home and paste each platform’s calendar link. Stayledger keeps one ledger of every stay, flags overlaps and counts nights against local caps. Prefer to look around first? Load sample homes and stays.'
      : 'Add a home and paste each platform’s calendar link. Stayledger keeps one ledger of every stay, flags overlaps and counts nights against local caps.',
  );
  protected readonly loadingDemo = signal(false);

  protected async newReservation(): Promise<void> {
    const saved = await openReservationForm(this.dialogs, { orgId: this.org.requireOrgId() });
    if (saved) this.summary.reload();
  }

  protected async loadDemo(): Promise<void> {
    if (this.loadingDemo()) return;
    this.loadingDemo.set(true);
    try {
      if (!(await this.demo.load(this.org.requireOrgId()))) return;
      this.summary.reload();
      this.onboarding.reload();
      this.properties.reload();
    } finally {
      this.loadingDemo.set(false);
    }
  }
}
