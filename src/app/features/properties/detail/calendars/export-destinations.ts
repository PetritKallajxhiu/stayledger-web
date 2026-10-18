import {
  CHANNEL_CATALOG,
  type ChannelKey,
  channelName,
  type ExportDestination,
  type ExportFeed,
} from '@stayledger/contracts';

export interface DestinationOption {
  value: ExportDestination;
  label: string;
  /** Where to paste the link on that platform. */
  note: string;
}

const ANY_CALENDAR_LABEL = 'Any calendar';

/** "Airbnb", or "Any calendar" for the generic feed. */
export function destinationName(destination: ExportDestination): string {
  return destination === 'any' ? ANY_CALENDAR_LABEL : channelName(destination);
}

export interface DestinationInstructions {
  importLocation: string;
  refreshNote: string;
  /** Platform limits worth knowing before relying on the link. */
  caveats: readonly string[];
}

/** Where (and how often) the destination reads the hub link, and what can get in the way. */
export function destinationInstructions(destination: ExportDestination): DestinationInstructions {
  if (destination === 'any') {
    return {
      importLocation:
        'Paste it into any platform or calendar app that can subscribe to an iCal link.',
      refreshNote: 'Each calendar decides how often it reads the link.',
      caveats: [],
    };
  }
  const { importLocation, refreshNote, caveats } = CHANNEL_CATALOG[destination].ical;
  return {
    importLocation: importLocation ?? 'This platform does not document where to import a link.',
    refreshNote,
    caveats,
  };
}

/**
 * Destinations a new hub link can be created for: every platform that can
 * import a calendar link and has no link for this property yet, followed by
 * the generic "any calendar" feed. One link per destination keeps each
 * platform's own bookings out of what it reads (no echoes).
 */
export function exportDestinationOptions(feeds: readonly ExportFeed[]): DestinationOption[] {
  const used = new Set<ExportDestination>(feeds.map((feed) => feed.destination));
  const platforms = (Object.keys(CHANNEL_CATALOG) as ChannelKey[])
    .filter((key) => CHANNEL_CATALOG[key].ical.importIntoChannel && !used.has(key))
    .map((key) => ({
      value: key,
      label: CHANNEL_CATALOG[key].name,
      note:
        key === 'other'
          ? 'For a site whose own calendar you connected as “Other calendar”: its entries are left out.'
          : destinationInstructions(key).importLocation,
    }));
  const any: DestinationOption[] = used.has('any')
    ? []
    : [
        {
          value: 'any',
          label: ANY_CALENDAR_LABEL,
          note: 'Every stay and block, for calendar apps or sites you do not import from.',
        },
      ];
  return [...platforms, ...any];
}
