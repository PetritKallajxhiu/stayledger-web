import { Component, computed, inject, input, resource } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { todayIn } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { ComplianceApi } from '../../core/data/insights-api';
import { OrgContext } from '../../core/org/org-context';
import {
  JurisdictionRuleSummary,
  LEGAL_DISCLAIMER,
  LEGAL_DISCLAIMER_HEADING,
} from '../../shared/properties/jurisdiction-rule';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Card } from '../../ui/card';
import { EmptyState } from '../../ui/empty-state';
import { PageHeader } from '../../ui/page-header';
import { SectionHeading } from '../../ui/section-heading';
import { Skeleton } from '../../ui/skeleton';
import {
  groupStatuses,
  parseYear,
  REFERENCE_RULES,
  selectableYears,
} from './compliance-overview-model';
import { ComplianceTable } from './compliance-table';
import { plansWith } from '../properties/detail/compliance/compliance-form';

/** Night caps and registrations across every property, for this year or last year. */
@Component({
  selector: 'app-compliance-overview',
  imports: [
    Button,
    Callout,
    Card,
    ComplianceTable,
    EmptyState,
    JurisdictionRuleSummary,
    PageHeader,
    RouterLink,
    SectionHeading,
    Skeleton,
  ],
  templateUrl: './compliance-overview.html',
})
export class ComplianceOverview {
  private readonly api = inject(ComplianceApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query param. */
  readonly year = input<string>();

  protected readonly orgId = this.org.orgId;
  protected readonly currentYear = computed(() =>
    Number(todayIn(this.org.organization()?.timezone ?? 'UTC').slice(0, 4)),
  );
  protected readonly years = computed(() => selectableYears(this.currentYear()));
  protected readonly selectedYear = computed(() => parseYear(this.year(), this.currentYear()));
  protected readonly trackingIncluded = computed(
    () => this.org.organization()?.plan.entitlements.complianceTracking ?? true,
  );
  protected readonly trackingPlans = plansWith('complianceTracking');
  protected readonly canWrite = computed(() => this.org.can('compliance:write'));
  protected readonly canAddProperty = computed(() => this.org.can('properties:write'));
  protected readonly disclaimerHeading = LEGAL_DISCLAIMER_HEADING;
  protected readonly disclaimer = LEGAL_DISCLAIMER;
  protected readonly rules = REFERENCE_RULES;

  protected readonly overview = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId, year: this.selectedYear() } : undefined;
    },
    loader: ({ params }) => this.api.overview(params.orgId, params.year),
  });
  protected readonly groups = computed(() =>
    this.overview.hasValue() ? groupStatuses(this.overview.value().statuses) : null,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.overview.error();
    return error ? toApiError(error).message : null;
  });

  protected selectYear(year: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { year: year === this.currentYear() ? null : year },
      queryParamsHandling: 'merge',
    });
  }
}
