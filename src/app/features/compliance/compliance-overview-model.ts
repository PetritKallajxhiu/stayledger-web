import {
  type ComplianceLevel,
  type ComplianceStatus,
  type JurisdictionRule,
  JURISDICTIONS,
} from '@stayledger/contracts';

/** Most pressing first. */
const LEVEL_ORDER: Readonly<Record<ComplianceLevel, number>> = {
  over_limit: 0,
  at_limit: 1,
  approaching: 2,
  ok: 3,
  not_tracked: 4,
};

export interface ComplianceGroups {
  tracked: ComplianceStatus[];
  untracked: ComplianceStatus[];
}

/** Properties with a rule (most pressing first), and those without one (by name). */
export function groupStatuses(statuses: readonly ComplianceStatus[]): ComplianceGroups {
  const byName = (a: ComplianceStatus, b: ComplianceStatus) =>
    a.propertyName.localeCompare(b.propertyName);
  return {
    tracked: statuses
      .filter((status) => status.settings.jurisdiction !== null)
      .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || byName(a, b)),
    untracked: statuses.filter((status) => status.settings.jurisdiction === null).sort(byName),
  };
}

export interface EnforcementState {
  label: string;
  tone: 'neutral' | 'brand' | 'warning';
}

/** Whether hub links block the rest of the year: active now, armed, or off. */
export function enforcementState(status: ComplianceStatus): EnforcementState {
  if (status.enforcementActive) return { label: 'Blocking', tone: 'warning' };
  if (status.settings.enforceInExportFeeds) return { label: 'On', tone: 'brand' };
  return { label: 'Off', tone: 'neutral' };
}

/** The years the overview offers: this year and last year. */
export function selectableYears(currentYear: number): number[] {
  return [currentYear, currentYear - 1];
}

/** A requested year, if it is one we offer; otherwise the current year. */
export function parseYear(value: string | undefined, currentYear: number): number {
  const year = Number(value);
  return selectableYears(currentYear).includes(year) ? year : currentYear;
}

/** Real rules for the reference list; the custom rule is described separately. */
export const REFERENCE_RULES: readonly JurisdictionRule[] = Object.values(JURISDICTIONS).filter(
  (rule) => rule.code !== 'custom',
);
