import {
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  type ComplianceStatus,
  JURISDICTION_CODES,
  JURISDICTIONS,
  type PlanEntitlements,
} from '@stayledger/contracts';
import { map } from 'rxjs';
import { toApiError } from '../../../../core/api/api';
import { ComplianceApi } from '../../../../core/data/insights-api';
import {
  JurisdictionRuleSummary,
  LEGAL_DISCLAIMER,
  LEGAL_DISCLAIMER_HEADING,
} from '../../../../shared/properties/jurisdiction-rule';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { Field } from '../../../../ui/field';
import { SelectInput, Switch, TextInput } from '../../../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../../../ui/validation';
import {
  COMPLIANCE_LIMITS,
  createComplianceForm,
  effectiveCap,
  enforcementGate,
  fromSettings,
  NOT_TRACKED,
  registrationFormatOk,
  ruleFor,
  syncCapValidators,
  toComplianceRequest,
  toJurisdiction,
  trackingGate,
} from './compliance-form';

/** The property's night-cap rule, registration and enforcement settings. */
@Component({
  selector: 'app-compliance-settings-form',
  imports: [
    Button,
    Callout,
    Field,
    JurisdictionRuleSummary,
    ReactiveFormsModule,
    RouterLink,
    SelectInput,
    Switch,
    TextInput,
  ],
  templateUrl: './compliance-settings-form.html',
})
export class ComplianceSettingsForm {
  private readonly api = inject(ComplianceApi);
  private readonly injector = inject(Injector);

  readonly status = input.required<ComplianceStatus>();
  readonly orgId = input.required<string>();
  readonly entitlements = input.required<PlanEntitlements>();
  readonly canWrite = input(false);
  /** Router commands for the workspace plan page. */
  readonly planLink = input.required<readonly unknown[]>();
  readonly saved = output<ComplianceStatus>();

  protected readonly form = createComplianceForm(inject(NonNullableFormBuilder));
  protected readonly limits = COMPLIANCE_LIMITS;
  protected readonly notTracked = NOT_TRACKED;
  protected readonly rules = JURISDICTION_CODES.map((code) => JURISDICTIONS[code]);
  protected readonly disclaimerHeading = LEGAL_DISCLAIMER_HEADING;
  protected readonly disclaimer = LEGAL_DISCLAIMER;
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly planError = signal<string | null>(null);

  protected readonly value = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly rule = computed(() => ruleFor(this.value().jurisdiction));
  protected readonly cap = computed(() => {
    const { jurisdiction, capOverride } = this.value();
    return effectiveCap(toJurisdiction(jurisdiction), capOverride);
  });
  protected readonly tracking = computed(() => trackingGate(this.entitlements()));
  protected readonly enforcement = computed(() => enforcementGate(this.entitlements(), this.cap()));
  protected readonly registrationOk = computed(() =>
    registrationFormatOk(this.rule(), this.value().registrationNumber),
  );
  protected readonly capHint = computed(() => {
    const rule = this.rule();
    if (!rule) return null;
    if (rule.code === 'custom')
      return 'Required for a custom rule: the most nights you may let per calendar year.';
    if (rule.capNights === null)
      return 'This rule has no cap. Set one only if a local limit applies to you.';
    return `Leave empty to use the rule’s ${rule.capNights} nights. Set your own if your area uses a different limit.`;
  });
  protected readonly registrationHint = computed(() => {
    const rule = this.rule();
    if (!rule) return null;
    const example = rule.registration.example ? ` For example ${rule.registration.example}.` : '';
    return `${rule.registration.required ? 'Required' : 'Optional'} for this rule.${example}`;
  });

  constructor() {
    // Load the saved settings whenever the status changes (first load, after saving).
    effect(() => {
      const settings = this.status().settings;
      untracked(() => {
        this.form.reset(fromSettings(settings));
        syncCapValidators(this.form);
      });
    });
    this.form.controls.jurisdiction.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => syncCapValidators(this.form));
    // Read-only members and plan limits disable what cannot be changed.
    effect(() => {
      const writable = this.canWrite();
      const enforcementAvailable = this.enforcement().available;
      untracked(() => {
        if (!writable) {
          this.form.disable({ emitEvent: false });
          return;
        }
        this.form.enable({ emitEvent: false });
        const enforce = this.form.controls.enforceInExportFeeds;
        if (enforcementAvailable) enforce.enable({ emitEvent: false });
        else enforce.disable({ emitEvent: false });
      });
    });
  }

  protected async save(formEl: HTMLFormElement): Promise<void> {
    if (this.saving() || !this.canWrite()) return;
    this.formError.set(null);
    this.planError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formEl, this.injector);
      return;
    }
    this.saving.set(true);
    try {
      const status = await this.api.updateProperty(
        this.orgId(),
        this.status().propertyId,
        toComplianceRequest(this.form.getRawValue(), this.entitlements()),
      );
      this.saved.emit(status);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'plan_limit_reached') {
        this.planError.set(apiError.message);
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
}
