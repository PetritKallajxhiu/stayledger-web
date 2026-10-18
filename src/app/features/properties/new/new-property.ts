import { Component, computed, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { toApiError } from '../../../core/api/api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { loadAllProperties } from '../../../shared/properties/property-directory';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { PageHeader } from '../../../ui/page-header';
import { ToastService } from '../../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../../ui/validation';
import { PropertyFields } from '../form/property-fields';
import { createPropertyForm, nextUnusedColor, toPropertyRequest } from '../form/property-form';

/** "Add property": one rentable unit, then straight on to connecting its calendars. */
@Component({
  selector: 'app-new-property',
  imports: [Button, Callout, Card, PageHeader, PropertyFields, ReactiveFormsModule, RouterLink],
  template: `
    <app-page-header
      heading="Add property"
      description="One rentable unit, such as a flat, a house or a room you list on its own. Next, you connect each platform’s calendar link to it."
      [breadcrumbs]="[{ label: 'Properties', link: propertiesLink() }]"
    />

    <form
      #formEl
      class="max-w-3xl space-y-6"
      novalidate
      [formGroup]="form"
      (ngSubmit)="save(formEl)"
    >
      @if (planLimit() ?? limitNotice(); as message) {
        <app-callout
          tone="warning"
          heading="Your plan’s property limit is reached"
          [attr.role]="planLimit() ? 'alert' : null"
        >
          {{ message }}
          <a [routerLink]="settingsLink()">See your plan and usage</a>
        </app-callout>
      }
      @if (formError(); as message) {
        <app-callout tone="danger" role="alert">{{ message }}</app-callout>
      }
      <app-card>
        <app-property-fields [form]="form" />
      </app-card>
      <div class="flex flex-wrap justify-end gap-2">
        <a appButton [routerLink]="propertiesLink()">Cancel</a>
        <button type="submit" appButton variant="primary" [loading]="saving()">Add property</button>
      </div>
    </form>
  `,
})
export class NewProperty {
  private readonly api = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);

  protected readonly form = createPropertyForm(inject(NonNullableFormBuilder), {
    timezone: this.org.organization()?.timezone ?? 'UTC',
    country: this.org.organization()?.country ?? '',
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly planLimit = signal<string | null>(null);
  /** Warns up front when the plan has no room, using the usage loaded with the workspace. */
  protected readonly limitNotice = computed(() => {
    const plan = this.org.organization()?.plan;
    const max = plan?.entitlements.maxProperties ?? null;
    if (!plan || max === null || plan.usage.properties < max) return null;
    return `Your ${plan.name} plan includes ${max} active ${max === 1 ? 'property' : 'properties'}, and all are in use. Archive a property or change plan to add another.`;
  });
  protected readonly propertiesLink = computed(() => ['/app', this.org.orgId(), 'properties']);
  protected readonly settingsLink = computed(() => [
    '/app',
    this.org.orgId(),
    'settings',
    'organization',
  ]);

  constructor() {
    void this.suggestColor();
  }

  protected async save(formEl: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    this.formError.set(null);
    this.planLimit.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formEl, this.injector);
      return;
    }
    const orgId = this.org.requireOrgId();
    this.saving.set(true);
    try {
      const property = await this.api.create(orgId, toPropertyRequest(this.form.getRawValue()));
      // Refreshes the plan usage; if it fails, the next workspace load catches up.
      this.org.reload().catch(() => undefined);
      this.toasts.success('Property added', {
        message: `Now connect ${property.name}’s calendars.`,
      });
      await this.router.navigate(['/app', orgId, 'properties', property.id, 'calendars'], {
        queryParams: { connect: 1 },
      });
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'plan_limit_reached') {
        this.planLimit.set(apiError.message);
        return;
      }
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (unmatched.length) this.formError.set(unmatched.join(' '));
      else if (!apiError.fieldErrors.length) this.formError.set(apiError.message);
      focusFirstInvalid(formEl, this.injector);
    } finally {
      this.saving.set(false);
    }
  }

  /** Preselects the first colour no other property uses, unless the member already chose one. */
  private async suggestColor(): Promise<void> {
    const orgId = this.org.orgId();
    if (!orgId) return;
    try {
      const properties = await loadAllProperties(this.api, orgId);
      const color = nextUnusedColor(properties.map((p) => p.color));
      const control = this.form.controls.color;
      if (color && control.value === null && control.pristine) control.setValue(color);
    } catch {
      // Without the list the API picks the next unused colour on save.
    }
  }
}
