import {
  countryGroups,
  countryName,
  countryOptions,
  detectCountry,
  timeZoneGroups,
  timeZoneLabel,
} from './region-options';

describe('region options', () => {
  it('lists real countries by name, without groupings or reserved codes', () => {
    const codes = countryOptions().map((o) => o.value);
    expect(codes).toContain('GB');
    expect(codes).toContain('NL');
    expect(codes).not.toContain('EU');
    expect(codes).not.toContain('UN');
    expect(codes).not.toContain('ZZ');
    expect(codes.length).toBeGreaterThan(200);
    const labels = countryOptions().map((o) => o.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'en-GB')));
  });

  it('puts common countries first, then all of them', () => {
    const [common, all] = countryGroups();
    expect(common?.label).toBe('Common');
    expect(common?.options[0]).toEqual({ value: 'GB', label: 'United Kingdom' });
    expect(all?.options.length).toBe(countryOptions().length);
  });

  it('names countries and detects the region of a language tag', () => {
    expect(countryName('FR')).toBe('France');
    expect(detectCountry(['en', 'en-GB'])).toBe('GB');
    expect(detectCountry(['nl-NL'])).toBe('NL');
    expect(detectCountry(['en', 'de'])).toBeNull();
  });

  it('groups time zones by region with the place name first', () => {
    const winter = new Date('2026-01-15T12:00:00Z');
    const groups = timeZoneGroups([], winter);
    const europe = groups.find((g) => g.label === 'Europe');
    expect(europe?.options).toContainEqual({ value: 'Europe/London', label: 'London (GMT)' });
    expect(europe?.options).toContainEqual({ value: 'Europe/Paris', label: 'Paris (GMT+1)' });
    const americas = groups.find((g) => g.label === 'Americas');
    expect(americas?.options).toContainEqual({
      value: 'America/New_York',
      label: 'New York (GMT-5)',
    });
  });

  it('always offers a zone that must stay selectable, such as a saved UTC', () => {
    const values = timeZoneGroups(['UTC']).flatMap((g) => g.options.map((o) => o.value));
    expect(values).toContain('UTC');
    expect(
      timeZoneGroups(['Not/AZone']).flatMap((g) => g.options.map((o) => o.value)),
    ).not.toContain('Not/AZone');
  });

  it('labels a zone for read-only display', () => {
    expect(timeZoneLabel('Europe/Amsterdam', new Date('2026-07-01T12:00:00Z'))).toBe(
      'Europe/Amsterdam (GMT+2)',
    );
  });
});
