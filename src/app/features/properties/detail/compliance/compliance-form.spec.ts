import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { JURISDICTIONS, PLANS, type PropertyComplianceSettings } from '@stayledger/contracts';
import {
  capOverrideRequired,
  createComplianceForm,
  effectiveCap,
  enforcementGate,
  fromSettings,
  plansWith,
  registrationFormatOk,
  syncCapValidators,
  toComplianceRequest,
  trackingGate,
} from './compliance-form';

const SETTINGS: PropertyComplianceSettings = {
  propertyId: 'p1',
  jurisdiction: 'GB-LND',
  capOverride: null,
  registrationNumber: null,
  priorNights: 12,
  priorNightsYear: 2026,
  enforceInExportFeeds: true,
  bufferNights: 2,
};

function form() {
  return createComplianceForm(TestBed.inject(NonNullableFormBuilder));
}

describe('compliance form rules', () => {
  it('requires a cap override only for the custom rule', () => {
    expect(capOverrideRequired('custom')).toBe(true);
    expect(capOverrideRequired('GB-LND')).toBe(false);
    expect(capOverrideRequired(null)).toBe(false);

    const f = form();
    f.controls.jurisdiction.setValue('custom');
    syncCapValidators(f);
    expect(f.controls.capOverride.hasValidator(Validators.required)).toBe(true);
    expect(f.controls.capOverride.errors).toEqual({ required: true });
    f.controls.capOverride.setValue(60);
    expect(f.valid).toBe(true);

    f.controls.jurisdiction.setValue('FR-PAR');
    f.controls.capOverride.setValue(null);
    syncCapValidators(f);
    expect(f.controls.capOverride.hasValidator(Validators.required)).toBe(false);
    expect(f.valid).toBe(true);
  });

  it('keeps caps, prior nights and buffers within the API limits', () => {
    const f = form();
    f.controls.capOverride.setValue(400);
    f.controls.priorNights.setValue(-1);
    f.controls.bufferNights.setValue(31);
    expect(f.controls.capOverride.errors?.['max']).toBeTruthy();
    expect(f.controls.priorNights.errors?.['min']).toBeTruthy();
    expect(f.controls.bufferNights.errors?.['max']).toBeTruthy();
    f.controls.capOverride.setValue(90.5);
    expect(f.controls.capOverride.errors).toEqual({ wholeNumber: 'Enter a whole number.' });
  });

  it('uses the override, else the rule default, as the effective cap', () => {
    expect(effectiveCap('GB-LND', null)).toBe(90);
    expect(effectiveCap('GB-LND', 60)).toBe(60);
    expect(effectiveCap('ES', null)).toBeNull();
    expect(effectiveCap('custom', null)).toBeNull();
    expect(effectiveCap(null, 60)).toBeNull();
  });

  it('gates tracking and enforcement by plan, and enforcement by having a cap', () => {
    expect(trackingGate(PLANS.free.entitlements).available).toBe(false);
    expect(trackingGate(PLANS.free.entitlements).reason).toContain('Host and Pro');
    expect(trackingGate(PLANS.host.entitlements)).toEqual({ available: true, reason: null });

    expect(enforcementGate(PLANS.host.entitlements, 90)).toEqual({
      available: false,
      reason: 'Blocking hub links at the limit is included in the Pro plan.',
    });
    expect(enforcementGate(PLANS.pro.entitlements, null).available).toBe(false);
    expect(enforcementGate(PLANS.pro.entitlements, 90)).toEqual({ available: true, reason: null });
    expect(plansWith('limitEnforcement')).toBe('Pro');
  });

  it('checks registration numbers against the rule format, ignoring case and spaces', () => {
    const paris = JURISDICTIONS['FR-PAR'];
    expect(registrationFormatOk(paris, '75056 000123 45')).toBe(true);
    expect(registrationFormatOk(paris, '7505600012ab')).toBe(false);
    expect(registrationFormatOk(paris, '')).toBeNull();
    expect(registrationFormatOk(JURISDICTIONS['NL-AMS'], 'anything')).toBeNull();
    expect(registrationFormatOk(null, '123')).toBeNull();
  });

  it('round-trips saved settings and never sends enforcement the plan does not include', () => {
    const value = fromSettings(SETTINGS);
    expect(value.jurisdiction).toBe('GB-LND');
    expect(value.registrationNumber).toBe('');

    expect(toComplianceRequest(value, PLANS.pro.entitlements)).toEqual({
      jurisdiction: 'GB-LND',
      capOverride: null,
      registrationNumber: null,
      priorNights: 12,
      enforceInExportFeeds: true,
      bufferNights: 2,
    });
    expect(toComplianceRequest(value, PLANS.host.entitlements).enforceInExportFeeds).toBe(false);
  });

  it('stops tracking with a null jurisdiction and trims the registration number', () => {
    const request = toComplianceRequest(
      { ...fromSettings(SETTINGS), jurisdiction: '', registrationNumber: '  AB 12 ' },
      PLANS.pro.entitlements,
    );
    expect(request.jurisdiction).toBeNull();
    expect(request.enforceInExportFeeds).toBe(false);
    expect(request.registrationNumber).toBe('AB 12');
  });
});
