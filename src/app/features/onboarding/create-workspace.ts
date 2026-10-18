import { Component, computed, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft } from '@ng-icons/lucide';
import { TRIAL_DAYS } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { OrganizationsApi } from '../../core/data/organizations-api';
import { lastOrgId } from '../../core/org/org-context';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { ToastService } from '../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../ui/validation';
import { Wordmark } from '../../ui/wordmark';
import { injectSignOut } from '../auth/sign-out';
import { DEMO_DATA_SUMMARY, demoWorkspaceName } from './demo-data';
import { detectCountry, detectTimeZone } from '../../shared/locale/region-options';
import { WorkspaceFields, workspaceForm } from './workspace-fields';

type Busy = 'create' | 'demo' | null;

/** Country used for a demo workspace when the form has none (demo homes carry their own). */
const DEMO_FALLBACK_COUNTRY = 'GB';

/**
 * `/app/onboarding`, outside the app shell: create a workspace, or create one
 * filled with demo data to look around first. Also reached from the
 * workspace switcher to create another workspace.
 */
@Component({
  selector: 'app-create-workspace',
  imports: [Button, Callout, NgIcon, ReactiveFormsModule, RouterLink, WorkspaceFields, Wordmark],
  viewProviders: [provideIcons({ lucideArrowLeft })],
  host: { class: 'flex min-h-dvh flex-col bg-paper' },
  templateUrl: './create-workspace.html',
})
export class CreateWorkspace {
  private readonly orgsApi = inject(OrganizationsApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly endSession = injectSignOut();

  protected readonly demoSummary = DEMO_DATA_SUMMARY;
  protected readonly trialNote = `Every workspace starts with a ${TRIAL_DAYS}-day trial with everything included. You can change these details later in Settings.`;
  protected readonly user = this.session.user;
  protected readonly firstName = computed(() => this.user()?.name.trim().split(/\s+/)[0] ?? null);
  /** Where "Back to …" goes when the user already has workspaces. */
  protected readonly current = computed(() => {
    const memberships = this.session.memberships();
    return memberships.find((m) => m.organizationId === lastOrgId()) ?? memberships[0] ?? null;
  });

  private readonly detectedTimeZone = detectTimeZone();
  protected readonly zonesToInclude = [this.detectedTimeZone];
  protected readonly form = workspaceForm(inject(NonNullableFormBuilder), {
    name: '',
    country: detectCountry(typeof navigator === 'undefined' ? [] : navigator.languages) ?? '',
    timezone: this.detectedTimeZone,
  });

  protected readonly busy = signal<Busy>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly demoError = signal<string | null>(null);

  protected async create(formElement: HTMLFormElement): Promise<void> {
    if (this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    this.busy.set('create');
    this.formError.set(null);
    const { name, country, timezone } = this.form.getRawValue();
    try {
      const organization = await this.orgsApi.create({ name: name.trim(), country, timezone });
      await this.session.refresh();
      this.toasts.success('Workspace created', { message: 'Next: add your first property.' });
      await this.router.navigate(['/app', organization.id, 'setup']);
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.formError.set(unmatched.join(' ') || apiError.message);
      }
    } finally {
      this.busy.set(null);
    }
  }

  protected async explore(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('demo');
    this.demoError.set(null);
    const { country, timezone } = this.form.getRawValue();
    let organizationId: string;
    try {
      const organization = await this.orgsApi.create({
        name: demoWorkspaceName(this.user()?.name),
        country: this.form.controls.country.valid ? country : DEMO_FALLBACK_COUNTRY,
        timezone: this.form.controls.timezone.valid ? timezone : this.detectedTimeZone,
      });
      organizationId = organization.id;
    } catch (error) {
      this.demoError.set(toApiError(error).message);
      this.busy.set(null);
      return;
    }
    try {
      await this.orgsApi.loadDemoData(organizationId);
      await this.session.refresh();
      this.toasts.success('Demo workspace ready', {
        message: 'Look around freely. Remove the demo data in Settings when you are done.',
      });
      await this.router.navigate(['/app', organizationId, 'dashboard']);
    } catch (error) {
      // The workspace exists without demo data; carry on in its setup guide.
      await this.session.refresh().catch(() => null);
      this.toasts.error('Demo data could not be loaded', {
        message: `${toApiError(error).message} You can try again from the setup guide.`,
      });
      await this.router.navigate(['/app', organizationId, 'setup']);
    } finally {
      this.busy.set(null);
    }
  }

  protected async signOut(): Promise<void> {
    if (await this.endSession()) await this.router.navigate(['/signin']);
  }
}
