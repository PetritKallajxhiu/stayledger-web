import { Component, computed, inject, Injector, input, type OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import type { Organization } from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { SessionStore } from '../../../core/auth/session-store';
import { OrganizationsApi } from '../../../core/data/organizations-api';
import { OrgContext } from '../../../core/org/org-context';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { ToastService } from '../../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../../ui/validation';
import { countryName, timeZoneLabel } from '../../../shared/locale/region-options';
import { WorkspaceFields, workspaceForm } from '../../onboarding/workspace-fields';

/** Name, country and time zone: an edit form for owners and admins, a summary for everyone else. */
@Component({
  selector: 'app-workspace-details-card',
  imports: [Button, Callout, Card, ReactiveFormsModule, WorkspaceFields],
  template: `
    <app-card
      heading="Workspace details"
      description="Shown in the workspace switcher; the time zone sets the dates on dashboards."
    >
      @if (canEdit()) {
        <form #formEl [formGroup]="form" (ngSubmit)="save(formEl)">
          @if (formError(); as message) {
            <app-callout class="mb-5" tone="danger" role="alert">{{ message }}</app-callout>
          }
          <app-workspace-fields [includeZones]="[organization().timezone]" />
          <div class="mt-6">
            <button type="submit" appButton variant="primary" [loading]="saving()">
              Save changes
            </button>
          </div>
        </form>
      } @else {
        <dl class="grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt class="text-caption text-ink-subtle">Workspace name</dt>
            <dd class="mt-0.5 font-medium text-ink">{{ organization().name }}</dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">Country</dt>
            <dd class="mt-0.5 text-ink">{{ country() }}</dd>
          </div>
          <div>
            <dt class="text-caption text-ink-subtle">Time zone</dt>
            <dd class="mt-0.5 text-ink">{{ timeZone() }}</dd>
          </div>
        </dl>
        <p class="mt-5 text-caption text-ink-subtle">
          Only owners and admins can change workspace details.
        </p>
      }
    </app-card>
  `,
})
export class WorkspaceDetailsCard implements OnInit {
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly org = inject(OrgContext);
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);

  readonly organization = input.required<Organization>();
  readonly canEdit = input(false);

  protected readonly country = computed(() => countryName(this.organization().country));
  protected readonly timeZone = computed(() => timeZoneLabel(this.organization().timezone));
  protected readonly form = workspaceForm(inject(NonNullableFormBuilder), {
    name: '',
    country: '',
    timezone: '',
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    const { name, country, timezone } = this.organization();
    this.form.reset({ name, country, timezone });
  }

  protected async save(formElement: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const { name, country, timezone } = this.form.getRawValue();
    const body = { name: name.trim(), country, timezone };
    this.saving.set(true);
    this.formError.set(null);
    try {
      const updated = await this.orgsApi.update(this.organization().id, body);
      this.org.set(updated);
      this.form.reset(body);
      this.toasts.success('Workspace saved');
      // Names in the workspace switcher come from the session.
      await this.session.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.formError.set(unmatched.join(' ') || apiError.message);
      }
    } finally {
      this.saving.set(false);
    }
  }
}
