import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';
import { type Property, PROPERTY_COLORS } from '@stayledger/contracts';
import { countryName } from '../../../shared/locale/region-options';
import {
  createPropertyForm,
  formatAddress,
  fromProperty,
  nextUnusedColor,
  toPropertyRequest,
} from './property-form';

const PROPERTY = {
  id: 'p1',
  name: 'Canal House',
  nickname: 'Canal 2B',
  address: {
    line1: 'Prinsengracht 2',
    city: 'Amsterdam',
    region: null,
    postalCode: '1015 AB',
    country: 'NL',
  },
  timezone: 'Europe/Amsterdam',
  unitType: 'entire_home',
  bedrooms: 2,
  maxGuests: 4,
  color: '#0f766e',
} as Property;

function form() {
  return createPropertyForm(TestBed.inject(NonNullableFormBuilder), {
    timezone: 'Europe/London',
    country: 'GB',
  });
}

describe('property form', () => {
  it('starts from the workspace time zone and country, with name and city required', () => {
    const f = form();
    expect(f.controls.timezone.value).toBe('Europe/London');
    expect(f.controls.address.controls.country.value).toBe('GB');
    expect(f.controls.name.errors).toEqual({ required: true });
    expect(f.controls.address.controls.city.errors).toEqual({ required: true });
  });

  it('rejects fractional or out-of-range room counts', () => {
    const f = form();
    f.controls.bedrooms.setValue(1.5);
    expect(f.controls.bedrooms.errors).toEqual({ wholeNumber: 'Enter a whole number.' });
    f.controls.maxGuests.setValue(0);
    expect(f.controls.maxGuests.errors?.['min']).toBeTruthy();
  });

  it('trims text, sends blanks as null and leaves the colour to the API when unset', () => {
    const f = form();
    f.patchValue({ name: '  Loft  ', nickname: ' ', address: { city: ' London ', line1: '' } });
    const request = toPropertyRequest(f.getRawValue());
    expect(request).toEqual({
      name: 'Loft',
      nickname: null,
      unitType: 'entire_home',
      bedrooms: null,
      maxGuests: null,
      address: { line1: null, city: 'London', region: null, postalCode: null, country: 'GB' },
      timezone: 'Europe/London',
    });
    expect('color' in request).toBe(false);
  });

  it('round-trips an existing property for editing', () => {
    const value = fromProperty(PROPERTY);
    expect(value.color).toBe('#0F766E');
    expect(value.address.region).toBe('');
    expect(toPropertyRequest(value)).toMatchObject({
      name: 'Canal House',
      nickname: 'Canal 2B',
      address: { region: null, postalCode: '1015 AB' },
      color: '#0F766E',
    });
  });

  it('suggests the first palette colour nobody uses', () => {
    expect(nextUnusedColor([])).toBe(PROPERTY_COLORS[0]);
    expect(nextUnusedColor([PROPERTY_COLORS[0].toLowerCase(), PROPERTY_COLORS[1]])).toBe(
      PROPERTY_COLORS[2],
    );
    expect(nextUnusedColor([...PROPERTY_COLORS])).toBeNull();
  });

  it('formats a one-line address with the country name', () => {
    expect(formatAddress(PROPERTY.address, countryName)).toBe(
      'Prinsengracht 2, Amsterdam, 1015 AB, Netherlands',
    );
  });
});
