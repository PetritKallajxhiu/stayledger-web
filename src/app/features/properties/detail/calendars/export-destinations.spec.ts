import { CHANNEL_CATALOG, type ExportDestination, type ExportFeed } from '@stayledger/contracts';
import {
  destinationInstructions,
  destinationName,
  exportDestinationOptions,
} from './export-destinations';

function feed(destination: ExportDestination): ExportFeed {
  return {
    id: destination,
    propertyId: 'p1',
    destination,
    includeBlocks: true,
    url: `https://stayledger.app/feeds/${destination}.ics`,
    lastAccessedAt: null,
    accessCount: 0,
    createdAt: '2026-10-01T10:00:00.000Z',
  };
}

describe('export destinations', () => {
  it('offers every platform that can import a link, then "Any calendar"', () => {
    const options = exportDestinationOptions([]);
    const importable = Object.values(CHANNEL_CATALOG)
      .filter((channel) => channel.ical.importIntoChannel)
      .map((channel) => channel.key);
    expect(options.map((o) => o.value)).toEqual([...importable, 'any']);
    expect(options.at(-1)?.label).toBe('Any calendar');
  });

  it('leaves out destinations that already have a hub link', () => {
    const values = exportDestinationOptions([feed('airbnb'), feed('any')]).map((o) => o.value);
    expect(values).not.toContain('airbnb');
    expect(values).not.toContain('any');
    expect(values).toContain('booking_com');
  });

  it('offers nothing once every destination is used', () => {
    const all = exportDestinationOptions([]).map((o) => feed(o.value));
    expect(exportDestinationOptions(all)).toEqual([]);
  });

  it('tells where to paste the link on each platform', () => {
    const airbnb = exportDestinationOptions([]).find((o) => o.value === 'airbnb');
    expect(airbnb?.note).toBe(CHANNEL_CATALOG.airbnb.ical.importLocation);
    expect(destinationInstructions('vrbo')).toEqual({
      importLocation: CHANNEL_CATALOG.vrbo.ical.importLocation,
      refreshNote: CHANNEL_CATALOG.vrbo.ical.refreshNote,
      caveats: CHANNEL_CATALOG.vrbo.ical.caveats,
    });
    expect(destinationInstructions('booking_com').caveats.join(' ')).toMatch(/rejecting/);
    expect(destinationInstructions('any').importLocation).toMatch(/iCal link/);
  });

  it('names destinations for headings and confirmations', () => {
    expect(destinationName('booking_com')).toBe('Booking.com');
    expect(destinationName('any')).toBe('Any calendar');
  });
});
