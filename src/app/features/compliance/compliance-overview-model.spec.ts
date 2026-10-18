import type { ComplianceLevel, ComplianceStatus } from '@stayledger/contracts';
import {
  enforcementState,
  groupStatuses,
  parseYear,
  REFERENCE_RULES,
  selectableYears,
} from './compliance-overview-model';

function status(
  name: string,
  level: ComplianceLevel,
  tracked = true,
  overrides: Partial<ComplianceStatus> = {},
): ComplianceStatus {
  return {
    propertyId: name,
    propertyName: name,
    year: 2026,
    settings: {
      propertyId: name,
      jurisdiction: tracked ? 'GB-LND' : null,
      capOverride: null,
      registrationNumber: null,
      priorNights: 0,
      priorNightsYear: null,
      enforceInExportFeeds: false,
      bufferNights: 0,
    },
    cap: tracked ? 90 : null,
    bookedNights: 0,
    stayedNights: 0,
    priorNights: 0,
    totalNights: 0,
    remainingNights: tracked ? 90 : null,
    usedRatio: null,
    level,
    limitReachedOn: null,
    enforcementActive: false,
    registration: { required: false, provided: false, valid: null },
    byChannel: [],
    ...overrides,
  };
}

describe('compliance overview model', () => {
  it('lists tracked properties most pressing first and untracked ones by name', () => {
    const groups = groupStatuses([
      status('Beach', 'ok'),
      status('Zed', 'not_tracked', false),
      status('Canal', 'over_limit'),
      status('Attic', 'approaching'),
      status('Alpha', 'not_tracked', false),
      status('Barn', 'approaching'),
    ]);
    expect(groups.tracked.map((s) => s.propertyName)).toEqual(['Canal', 'Attic', 'Barn', 'Beach']);
    expect(groups.untracked.map((s) => s.propertyName)).toEqual(['Alpha', 'Zed']);
  });

  it('describes whether hub links block the rest of the year', () => {
    expect(enforcementState(status('A', 'ok'))).toEqual({ label: 'Off', tone: 'neutral' });
    const armed = status('A', 'ok');
    armed.settings.enforceInExportFeeds = true;
    expect(enforcementState(armed)).toEqual({ label: 'On', tone: 'brand' });
    expect(enforcementState(status('A', 'at_limit', true, { enforcementActive: true }))).toEqual({
      label: 'Blocking',
      tone: 'warning',
    });
  });

  it('offers this year and last year only', () => {
    expect(selectableYears(2026)).toEqual([2026, 2025]);
    expect(parseYear('2025', 2026)).toBe(2025);
    expect(parseYear('2019', 2026)).toBe(2026);
    expect(parseYear(undefined, 2026)).toBe(2026);
  });

  it('references every real rule and leaves out the custom one', () => {
    expect(REFERENCE_RULES.map((rule) => rule.code)).not.toContain('custom');
    expect(REFERENCE_RULES.length).toBeGreaterThan(0);
  });
});
