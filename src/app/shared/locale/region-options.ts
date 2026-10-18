import { isValidTimeZone } from '@stayledger/contracts';
import { UI_LOCALE } from '../../ui/format/locale';

/**
 * Country and time-zone choices built from the browser's Intl data, so no
 * list of names is hard-coded and labels follow the UI locale.
 */

export interface RegionOption {
  value: string;
  label: string;
}

export interface OptionGroup {
  label: string;
  options: readonly RegionOption[];
}

/** Codes CLDR names that are not ISO 3166-1 countries (exceptional reservations, groupings, test codes). */
const NOT_COUNTRIES = new Set([
  'AC',
  'CP',
  'CQ',
  'DG',
  'EA',
  'EU',
  'EZ',
  'IC',
  'QO',
  'TA',
  'UN',
  'XA',
  'XB',
  'ZZ',
]);

/** Where most hosts we work with list their homes; shown first. */
export const COMMON_COUNTRIES: readonly string[] = [
  'GB',
  'IE',
  'FR',
  'NL',
  'ES',
  'PT',
  'IT',
  'DE',
  'AT',
  'GR',
  'HR',
  'US',
  'CA',
  'AU',
];

const regionNames = new Intl.DisplayNames([UI_LOCALE], { type: 'region', fallback: 'none' });

/** Every two-letter code from AA to ZZ; the ones with a name are countries or territories. */
function twoLetterCodes(): string[] {
  const codes: string[] = [];
  for (let first = 65; first <= 90; first++) {
    for (let second = 65; second <= 90; second++) {
      codes.push(String.fromCharCode(first, second));
    }
  }
  return codes;
}

let countries: readonly RegionOption[] | null = null;

/** ISO 3166-1 alpha-2 countries known to the browser, sorted by name. */
export function countryOptions(): readonly RegionOption[] {
  countries ??= twoLetterCodes()
    .filter((code) => !NOT_COUNTRIES.has(code))
    .flatMap((code) => {
      const label = regionNames.of(code);
      return label && label !== code ? [{ value: code, label }] : [];
    })
    .sort((a, b) => a.label.localeCompare(b.label, UI_LOCALE));
  return countries;
}

/** "Common" first, then every country. */
export function countryGroups(): OptionGroup[] {
  const all = countryOptions();
  const byCode = new Map(all.map((option) => [option.value, option]));
  const common = COMMON_COUNTRIES.flatMap((code) => {
    const option = byCode.get(code);
    return option ? [option] : [];
  });
  return [
    { label: 'Common', options: common },
    { label: 'All countries', options: all },
  ];
}

/** "GB" → "United Kingdom"; unknown codes are returned as they are. */
export function countryName(code: string): string {
  try {
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

/** The region of the first language tag that names one ("en-GB" → "GB"), else null. */
export function detectCountry(languages: readonly string[]): string | null {
  for (const tag of languages) {
    try {
      const region = new Intl.Locale(tag).region;
      if (region && /^[A-Z]{2}$/.test(region) && !NOT_COUNTRIES.has(region)) return region;
    } catch {
      // Ignore malformed language tags.
    }
  }
  return null;
}

/** The device's IANA time zone, or UTC when it cannot be read. */
export function detectTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone && isValidTimeZone(zone)) return zone;
  } catch {
    // Fall through to UTC.
  }
  return 'UTC';
}

const REGION_LABELS: Readonly<Record<string, string>> = {
  America: 'Americas',
  Indian: 'Indian Ocean',
  Atlantic: 'Atlantic Ocean',
  Pacific: 'Pacific Ocean',
};

/** "GMT+1" for Europe/Paris in winter, "GMT" for UTC (some runtimes say "GMT+0"). */
export function utcOffset(zone: string, now: Date = new Date()): string {
  try {
    const part = new Intl.DateTimeFormat('en-GB', { timeZone: zone, timeZoneName: 'shortOffset' })
      .formatToParts(now)
      .find((p) => p.type === 'timeZoneName');
    const offset = part?.value ?? '';
    return /^(GMT|UTC)[+-]0?0?(:00)?$/.test(offset) ? 'GMT' : offset;
  } catch {
    return '';
  }
}

/** "America/Argentina/Buenos_Aires" → "Argentina / Buenos Aires". */
function placeName(zone: string): string {
  const parts = zone.split('/');
  const place = parts.length > 1 ? parts.slice(1).join(' / ') : zone;
  return place.replaceAll('_', ' ');
}

function regionOf(zone: string): string {
  const [region] = zone.split('/');
  return zone.includes('/') && region && region !== 'Etc' ? region : 'Other';
}

/** "Europe/London (GMT+1)": the full id, for read-only display. */
export function timeZoneLabel(zone: string, now: Date = new Date()): string {
  const offset = utcOffset(zone, now);
  const name = zone.replaceAll('_', ' ');
  return offset ? `${name} (${offset})` : name;
}

interface ZoneEntry {
  zone: string;
  region: string;
  label: string;
}

let zoneEntries: ZoneEntry[] | null = null;

function entryFor(zone: string, now: Date): ZoneEntry {
  const offset = utcOffset(zone, now);
  const place = placeName(zone);
  return { zone, region: regionOf(zone), label: offset ? `${place} (${offset})` : place };
}

/**
 * Time zones grouped by region with place names first ("London (GMT+1)"),
 * so typing a city name in the native select jumps to it. `include` adds
 * zones the runtime does not list (e.g. a saved "UTC") so a current value
 * is always selectable.
 */
export function timeZoneGroups(
  include: readonly string[] = [],
  now: Date = new Date(),
): OptionGroup[] {
  zoneEntries ??= Intl.supportedValuesOf('timeZone').map((zone) => entryFor(zone, now));
  const known = new Set(zoneEntries.map((entry) => entry.zone));
  const extra = include
    .filter((zone) => zone && !known.has(zone) && isValidTimeZone(zone))
    .map((zone) => entryFor(zone, now));

  const groups = new Map<string, RegionOption[]>();
  for (const entry of [...zoneEntries, ...extra]) {
    const options = groups.get(entry.region) ?? [];
    options.push({ value: entry.zone, label: entry.label });
    groups.set(entry.region, options);
  }
  return [...groups.entries()]
    .map(([region, options]) => ({
      region,
      label: REGION_LABELS[region] ?? region,
      options: options.sort((a, b) => a.label.localeCompare(b.label, UI_LOCALE)),
    }))
    .sort((a, b) =>
      a.region === 'Other' ? 1 : b.region === 'Other' ? -1 : a.label.localeCompare(b.label),
    )
    .map(({ label, options }) => ({ label, options }));
}
