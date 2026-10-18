import {
  type ApiAvailability,
  INTEGRATION_PROVIDERS,
  type IntegrationProviderDefinition,
} from '@stayledger/contracts';
import type { Tone } from '../../../ui/badge';

export const AVAILABILITY_ORDER: readonly ApiAvailability[] = [
  'available',
  'planned',
  'requires_approval',
  'not_available',
];

export const AVAILABILITY_META: Readonly<
  Record<ApiAvailability, { label: string; tone: Tone; intro: string }>
> = {
  available: {
    label: 'Available now',
    tone: 'success',
    intro: 'Built and working today.',
  },
  planned: {
    label: 'Planned',
    tone: 'info',
    intro: 'Being built. Not available yet.',
  },
  requires_approval: {
    label: 'Needs partner approval',
    tone: 'warning',
    intro:
      'Not built. Each depends on a platform’s or partner’s approval, certification or a commercial agreement, so there is no date.',
  },
  not_available: {
    label: 'Not available to new software providers',
    tone: 'neutral',
    intro: 'Closed to new software providers. We do not use them.',
  },
};

export interface ProviderGroup {
  status: ApiAvailability;
  providers: IntegrationProviderDefinition[];
}

/** Providers grouped by availability, in a fixed order, leaving out empty groups. */
export function groupProviders(
  providers: readonly IntegrationProviderDefinition[] = INTEGRATION_PROVIDERS,
): ProviderGroup[] {
  return AVAILABILITY_ORDER.map((status) => ({
    status,
    providers: providers.filter((provider) => provider.status === status),
  })).filter((group) => group.providers.length > 0);
}
