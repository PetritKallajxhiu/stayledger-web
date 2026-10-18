import { type PlanDefinition, PLANS, TRIAL_DAYS } from '@stayledger/contracts';
import { formatEur } from '../../ui/format/numbers';
import type { FaqItem } from '../faq-list';

export const PUBLIC_PLANS: readonly PlanDefinition[] = Object.values(PLANS).filter(
  (plan) => plan.publiclyListed,
);

export interface ComparisonRow {
  label: string;
  values: string[];
}

function limit(value: number | null, singular: string): string {
  return value === null ? 'Unlimited' : value === 1 ? `1 ${singular}` : `Up to ${value}`;
}

/** Comparison derived from plan entitlements only, so it can never drift from what the server enforces. */
export const COMPARISON: readonly ComparisonRow[] = [
  {
    label: 'Price per property, per month',
    values: PUBLIC_PLANS.map((p) => formatEur(p.pricePerPropertyEur ?? 0)),
  },
  {
    label: 'Properties',
    values: PUBLIC_PLANS.map((p) => limit(p.entitlements.maxProperties, 'property')),
  },
  {
    label: 'Team members',
    values: PUBLIC_PLANS.map((p) => limit(p.entitlements.maxMembers, 'member')),
  },
  {
    label: 'Calendar sync',
    values: PUBLIC_PLANS.map((p) => `Every ${p.entitlements.minSyncIntervalMinutes} min`),
  },
  {
    label: 'Night-cap and registration tracking',
    values: PUBLIC_PLANS.map((p) =>
      p.entitlements.complianceTracking ? 'Included' : 'Not included',
    ),
  },
  {
    label: 'Block export feeds when a night cap is reached',
    values: PUBLIC_PLANS.map((p) =>
      p.entitlements.limitEnforcement ? 'Included' : 'Not included',
    ),
  },
  { label: 'Double-booking and feed alerts', values: PUBLIC_PLANS.map(() => 'Included') },
  { label: 'Hub export feeds', values: PUBLIC_PLANS.map(() => 'Included') },
];

const trial = PLANS.trial.entitlements;

export const PRICING_FAQ: readonly FaqItem[] = [
  {
    question: 'What counts as a property?',
    answer:
      'Each active home you track in Stayledger. Archived properties keep their history and do not count towards your plan.',
  },
  {
    question: 'What does the trial include?',
    answer: `Every new workspace starts with ${TRIAL_DAYS} days of Pro features, for up to ${trial.maxProperties} properties and ${trial.maxMembers} team members.`,
  },
  {
    question: 'What happens when the trial ends?',
    answer:
      'Billing is not live yet, so nothing is charged when the trial ends and there is no payment step today. Prices and plan details may still change before billing launches.',
  },
  {
    question: 'Are calendar connections limited?',
    answer:
      'No. Connect as many platform calendars to each property as you need, on every plan, and publish one hub link per platform.',
  },
];
