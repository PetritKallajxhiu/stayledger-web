import { Component, computed, inject } from '@angular/core';
import { OrgContext } from '../../../core/org/org-context';
import { DemoDataCard } from './demo-data-card';
import { PlanCard } from './plan-card';
import { WorkspaceDetailsCard } from './workspace-details-card';

/** `settings/organization`: workspace details, plan and usage, and demo data. */
@Component({
  selector: 'app-workspace-settings',
  imports: [DemoDataCard, PlanCard, WorkspaceDetailsCard],
  template: `
    @if (org.organization(); as organization) {
      <div class="space-y-6">
        <app-workspace-details-card [organization]="organization" [canEdit]="canEdit()" />
        @if (canSeePlan()) {
          <app-plan-card [plan]="organization.plan" [timezone]="organization.timezone" />
        }
        @if (organization.hasDemoData) {
          <app-demo-data-card [canRemove]="canEdit()" />
        }
      </div>
    }
  `,
})
export class WorkspaceSettings {
  protected readonly org = inject(OrgContext);
  protected readonly canEdit = computed(() => this.org.can('org:update'));
  protected readonly canSeePlan = computed(() => this.org.can('billing:read'));

  constructor() {
    // Refresh plan usage (properties and members change elsewhere); the cached copy shows meanwhile.
    this.org.reload().catch(() => undefined);
  }
}
