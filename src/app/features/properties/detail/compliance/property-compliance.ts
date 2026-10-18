import { Component, computed, inject, resource } from '@angular/core';
import type { ComplianceStatus } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ComplianceApi } from '../../../../core/data/insights-api';
import { OrgContext } from '../../../../core/org/org-context';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { Card } from '../../../../ui/card';
import { Skeleton } from '../../../../ui/skeleton';
import { ToastService } from '../../../../ui/toast';
import { PropertyDetailStore } from '../property-detail-store';
import { ComplianceSettingsForm } from './compliance-settings-form';
import { ComplianceStatusPanel } from './compliance-status-panel';

/** Compliance tab: the rule this property follows and where it stands this year. */
@Component({
  selector: 'app-property-compliance',
  imports: [Button, Callout, Card, ComplianceSettingsForm, ComplianceStatusPanel, Skeleton],
  template: `
    @if (errorMessage(); as message) {
      <app-callout tone="danger" heading="Compliance settings could not be loaded" role="alert">
        {{ message }}
        <div calloutActions>
          <button type="button" appButton size="sm" (click)="statusResource.reload()">
            Try again
          </button>
        </div>
      </app-callout>
    } @else if (status(); as status) {
      <div class="grid items-start gap-6 lg:grid-cols-5">
        <app-card
          class="lg:col-span-3"
          heading="Night cap and registration"
          description="Nights are counted per property across every platform and your manual entries, which no single platform does for you."
        >
          @if (entitlements(); as entitlements) {
            <app-compliance-settings-form
              [status]="status"
              [orgId]="orgId() ?? ''"
              [entitlements]="entitlements"
              [canWrite]="canWrite()"
              [planLink]="planLink()"
              (saved)="saved($event)"
            />
          }
        </app-card>
        <app-card class="lg:col-span-2" [heading]="'This year: ' + status.year">
          <app-compliance-status-panel [status]="status" [reservationsLink]="reservationsLink()" />
        </app-card>
      </div>
    } @else {
      <div aria-busy="true" class="grid gap-6 lg:grid-cols-5">
        <span class="sr-only">Loading compliance settings</span>
        <app-skeleton class="h-80 rounded-card lg:col-span-3" />
        <app-skeleton class="h-64 rounded-card lg:col-span-2" />
      </div>
    }
  `,
})
export class PropertyCompliance {
  private readonly store = inject(PropertyDetailStore);
  private readonly org = inject(OrgContext);
  private readonly api = inject(ComplianceApi);
  private readonly toasts = inject(ToastService);

  protected readonly orgId = this.org.orgId;
  protected readonly canWrite = computed(() => this.org.can('compliance:write'));
  protected readonly entitlements = computed(() => this.org.organization()?.plan.entitlements);
  protected readonly planLink = computed(() => ['/app', this.orgId(), 'settings', 'organization']);
  protected readonly reservationsLink = computed(() => ['/app', this.orgId(), 'reservations']);

  protected readonly statusResource = resource({
    params: () => {
      const orgId = this.org.orgId();
      const propertyId = this.store.propertyId();
      return orgId && propertyId ? { orgId, propertyId } : undefined;
    },
    loader: ({ params }) => this.api.property(params.orgId, params.propertyId),
  });
  protected readonly status = computed(() =>
    this.statusResource.hasValue() ? this.statusResource.value() : undefined,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.statusResource.error();
    return error ? toApiError(error).message : null;
  });

  protected saved(status: ComplianceStatus): void {
    this.statusResource.set(status);
    this.store.reload();
    this.toasts.success('Compliance settings saved', {
      message: status.settings.jurisdiction
        ? 'Night counts and alerts now follow this rule.'
        : 'This property is no longer tracked against a night cap.',
    });
  }
}
