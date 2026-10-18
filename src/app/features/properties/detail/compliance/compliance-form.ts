import { type NonNullableFormBuilder, Validators } from '@angular/forms';
import {
  type JurisdictionCode,
  type JurisdictionRule,
  JURISDICTIONS,
  type PlanEntitlements,
  PLANS,
  type PropertyComplianceSettings,
  type UpdatePropertyComplianceRequest,
} from '@stayledger/contracts';
import { wholeNumber } from '../../form/property-form';

/** Limits enforced by the API. */
export const COMPLIANCE_LIMITS = {
  cap: { min: 1, max: 366 },
  priorNights: { min: 0, max: 366 },
  bufferNights: { min: 0, max: 30 },
  registrationNumber: 64,
} as const;

/** Select value for "Not tracked" (`jurisdiction: null`). */
export const NOT_TRACKED = '';

export function createComplianceForm(fb: NonNullableFormBuilder) {
  return fb.group({
    jurisdiction: fb.control<JurisdictionCode | typeof NOT_TRACKED>(NOT_TRACKED),
    capOverride: fb.control<number | null>(null, capValidators(false)),
    registrationNumber: fb.control('', Validators.maxLength(COMPLIANCE_LIMITS.registrationNumber)),
    priorNights: fb.control<number | null>(0, [
      Validators.min(COMPLIANCE_LIMITS.priorNights.min),
      Validators.max(COMPLIANCE_LIMITS.priorNights.max),
      wholeNumber,
    ]),
    enforceInExportFeeds: fb.control(false),
    bufferNights: fb.control<number | null>(0, [
      Validators.min(COMPLIANCE_LIMITS.bufferNights.min),
      Validators.max(COMPLIANCE_LIMITS.bufferNights.max),
      wholeNumber,
    ]),
  });
}

export type ComplianceForm = ReturnType<typeof createComplianceForm>;
export type ComplianceFormValue = ReturnType<ComplianceForm['getRawValue']>;

function capValidators(required: boolean) {
  const rules = [
    Validators.min(COMPLIANCE_LIMITS.cap.min),
    Validators.max(COMPLIANCE_LIMITS.cap.max),
    wholeNumber,
  ];
  return required ? [Validators.required, ...rules] : rules;
}

/** A custom rule has no default cap, so the member must set one. */
export function capOverrideRequired(jurisdiction: JurisdictionCode | null): boolean {
  return jurisdiction === 'custom';
}

/** Re-applies the cap validators after the rule changed (required only for `custom`). */
export function syncCapValidators(form: ComplianceForm): void {
  const control = form.controls.capOverride;
  const jurisdiction = toJurisdiction(form.controls.jurisdiction.value);
  control.setValidators(capValidators(capOverrideRequired(jurisdiction)));
  control.updateValueAndValidity();
}

export function toJurisdiction(
  value: JurisdictionCode | typeof NOT_TRACKED,
): JurisdictionCode | null {
  return value === NOT_TRACKED ? null : value;
}

export function ruleFor(value: JurisdictionCode | typeof NOT_TRACKED): JurisdictionRule | null {
  const code = toJurisdiction(value);
  return code ? JURISDICTIONS[code] : null;
}

/** The cap that applies: the member's override, else the rule's default; `null` when uncapped. */
export function effectiveCap(
  jurisdiction: JurisdictionCode | null,
  capOverride: number | null,
): number | null {
  if (!jurisdiction) return null;
  return capOverride ?? JURISDICTIONS[jurisdiction].capNights;
}

/** "Host and Pro": the publicly sold plans that include a feature. */
export function plansWith(feature: 'complianceTracking' | 'limitEnforcement'): string {
  const names = Object.values(PLANS)
    .filter((plan) => plan.publiclyListed && plan.entitlements[feature])
    .map((plan) => plan.name);
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : (names[0] ?? 'a paid');
}

export interface Gate {
  available: boolean;
  /** Why the setting cannot be used; `null` when it can. */
  reason: string | null;
}

/** Whether night-cap tracking can be switched on with this plan. */
export function trackingGate(entitlements: PlanEntitlements): Gate {
  return entitlements.complianceTracking
    ? { available: true, reason: null }
    : {
        available: false,
        reason: `Night-cap and registration tracking is included in the ${plansWith('complianceTracking')} plans.`,
      };
}

/** Whether hub links may block the rest of the year at the cap. */
export function enforcementGate(entitlements: PlanEntitlements, cap: number | null): Gate {
  if (!entitlements.limitEnforcement) {
    return {
      available: false,
      reason: `Blocking hub links at the limit is included in the ${plansWith('limitEnforcement')} plan.`,
    };
  }
  if (cap === null) {
    return {
      available: false,
      reason: 'Needs a night cap: choose a rule with a cap, or set your own.',
    };
  }
  return { available: true, reason: null };
}

/** Upper-case, no spaces: the form the registration pattern applies to. */
export function normalizeRegistration(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/**
 * Whether a registration number matches the rule's format: `true`/`false`,
 * or `null` when the rule has no format or nothing is entered.
 */
export function registrationFormatOk(rule: JurisdictionRule | null, value: string): boolean | null {
  const normalized = normalizeRegistration(value);
  if (!rule?.registration.pattern || !normalized) return null;
  return new RegExp(rule.registration.pattern).test(normalized);
}

export function fromSettings(settings: PropertyComplianceSettings): ComplianceFormValue {
  return {
    jurisdiction: settings.jurisdiction ?? NOT_TRACKED,
    capOverride: settings.capOverride,
    registrationNumber: settings.registrationNumber ?? '',
    priorNights: settings.priorNights,
    enforceInExportFeeds: settings.enforceInExportFeeds,
    bufferNights: settings.bufferNights,
  };
}

export function toComplianceRequest(
  value: ComplianceFormValue,
  entitlements: PlanEntitlements,
): UpdatePropertyComplianceRequest {
  const jurisdiction = toJurisdiction(value.jurisdiction);
  const cap = effectiveCap(jurisdiction, value.capOverride);
  const registration = value.registrationNumber.trim();
  return {
    jurisdiction,
    capOverride: value.capOverride,
    registrationNumber: registration || null,
    priorNights: value.priorNights ?? 0,
    enforceInExportFeeds:
      value.enforceInExportFeeds && enforcementGate(entitlements, cap).available,
    bufferNights: value.bufferNights ?? 0,
  };
}
