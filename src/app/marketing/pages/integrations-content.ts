import {
  type ApiAvailability,
  CHANNEL_CATALOG,
  type ChannelDefinition,
  INTEGRATION_PROVIDERS,
  type IntegrationProviderDefinition,
} from '@stayledger/contracts';

/** Platforms in the comparison table; the generic "other" calendar (no platform, no API) gets one line below it. */
export const CHANNELS: readonly ChannelDefinition[] = Object.values(CHANNEL_CATALOG).filter(
  (channel) => channel.key !== 'other',
);

export const AVAILABILITY_LABELS: Readonly<Record<ApiAvailability, string>> = {
  available: 'Available now',
  planned: 'In development',
  requires_approval: 'Needs partner approval',
  not_available: 'Not available to new software providers',
};

/** Short API status for the table. */
export const API_LABELS: Readonly<Record<ApiAvailability, string>> = {
  available: 'Available',
  planned: 'Planned',
  requires_approval: 'Approved partners only',
  not_available: 'Closed to new providers',
};

const GROUP_INTROS: Readonly<Record<ApiAvailability, string>> = {
  available: 'Built and working today, on every plan.',
  planned: 'Being built. Not available yet.',
  requires_approval:
    'Not built. Each depends on a platform’s or partner’s approval, certification or a commercial agreement, so there is no date.',
  not_available: 'Closed to new software providers. We do not use them and do not claim to.',
};

const ORDER: readonly ApiAvailability[] = [
  'available',
  'planned',
  'requires_approval',
  'not_available',
];

export interface ProviderGroup {
  status: ApiAvailability;
  label: string;
  intro: string;
  /** Capabilities describe today's product only in the "available" group. */
  live: boolean;
  providers: IntegrationProviderDefinition[];
}

export const PROVIDER_GROUPS: readonly ProviderGroup[] = ORDER.map((status) => ({
  status,
  label: AVAILABILITY_LABELS[status],
  intro: GROUP_INTROS[status],
  live: status === 'available',
  providers: INTEGRATION_PROVIDERS.filter((p) => p.status === status),
})).filter((group) => group.providers.length > 0);

/** Badges only for what is unusual: every listed platform currently supports both directions. */
export function channelExceptions(channel: ChannelDefinition): string[] {
  return [
    channel.ical.importFromChannel ? null : 'No calendar export',
    channel.ical.importIntoChannel ? null : 'Cannot import our link',
  ].filter((label): label is string => label !== null);
}
