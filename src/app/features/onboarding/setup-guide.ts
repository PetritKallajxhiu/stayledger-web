import { Component, computed, inject, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { OnboardingStatus } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { OrganizationsApi } from '../../core/data/organizations-api';
import { PropertiesApi } from '../../core/data/properties-api';
import { OrgContext } from '../../core/org/org-context';
import { DemoDataActions } from '../../shared/demo/demo-data-actions';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { PageHeader } from '../../ui/page-header';
import { SectionHeading } from '../../ui/section-heading';
import { Skeleton } from '../../ui/skeleton';
import { DEMO_DATA_SUMMARY } from './demo-data';
import { SetupStepItem } from './setup-step-item';
import { buildSetupSteps, essentialsProgress, nextStep, type SetupStep } from './setup-steps';
import { SyncExplainer } from './sync-explainer';

interface SetupData {
  status: OnboardingStatus;
  firstPropertyId: string | null;
  propertyCount: number;
}

/** `/app/:orgId/setup`: the guided setup checklist, with how calendar sync works beside it. */
@Component({
  selector: 'app-setup-guide',
  imports: [
    Badge,
    Button,
    Callout,
    PageHeader,
    RouterLink,
    SectionHeading,
    SetupStepItem,
    Skeleton,
    SyncExplainer,
  ],
  templateUrl: './setup-guide.html',
})
export class SetupGuide {
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly router = inject(Router);
  private readonly demo = inject(DemoDataActions);
  protected readonly org = inject(OrgContext);

  protected readonly demoSummary = DEMO_DATA_SUMMARY;

  protected readonly data = resource({
    params: () => this.org.orgId() ?? undefined,
    loader: async ({ params: orgId }): Promise<SetupData> => {
      try {
        const [status, properties] = await Promise.all([
          this.orgsApi.onboarding(orgId),
          this.propertiesApi.list(orgId, { status: 'active', sort: 'createdAt', pageSize: 1 }),
        ]);
        return {
          status,
          firstPropertyId: properties.items[0]?.id ?? null,
          propertyCount: properties.total,
        };
      } catch (error) {
        throw toApiError(error);
      }
    },
  });

  protected readonly steps = computed<SetupStep[]>(() => {
    const orgId = this.org.orgId();
    if (!orgId || !this.data.hasValue()) return [];
    const { status, firstPropertyId } = this.data.value();
    return buildSetupSteps(status, orgId, firstPropertyId);
  });
  protected readonly essentials = computed(() => this.steps().filter((step) => !step.optional));
  protected readonly optional = computed(() => this.steps().filter((step) => step.optional));
  protected readonly progress = computed(() => essentialsProgress(this.steps()));
  protected readonly next = computed(() => nextStep(this.steps()));
  protected readonly complete = computed(
    () => this.data.hasValue() && this.data.value().status.essentialsComplete,
  );
  protected readonly offerDemo = computed(
    () =>
      this.data.hasValue() &&
      this.data.value().propertyCount === 0 &&
      this.org.can('org:update') &&
      !this.org.organization()?.hasDemoData,
  );
  protected readonly loadingDemo = signal(false);

  protected canAct(step: SetupStep): boolean {
    return step.done || this.org.can(step.permission);
  }

  protected async loadDemo(): Promise<void> {
    if (this.loadingDemo()) return;
    const orgId = this.org.requireOrgId();
    this.loadingDemo.set(true);
    try {
      if (await this.demo.load(orgId)) await this.router.navigate(['/app', orgId, 'dashboard']);
      else this.data.reload();
    } finally {
      this.loadingDemo.set(false);
    }
  }
}
