import type { AbstractControl, NonNullableFormBuilder, ValidationErrors } from '@angular/forms';
import { Validators } from '@angular/forms';
import {
  type CreatePropertyRequest,
  type Property,
  PROPERTY_COLORS,
  PROPERTY_NAME_MAX_LENGTH,
  type UnitType,
} from '@stayledger/contracts';

/** Limits enforced by the API for property fields that have no shared constant. */
export const PROPERTY_LIMITS = {
  nickname: 40,
  line1: 200,
  city: 120,
  region: 120,
  postalCode: 20,
  bedrooms: { min: 0, max: 100 },
  maxGuests: { min: 1, max: 100 },
} as const;

export type PropertyColor = (typeof PROPERTY_COLORS)[number];

/** Names for the calendar colours, so the swatches never rely on colour alone. */
export const PROPERTY_COLOR_NAMES: Readonly<Record<PropertyColor, string>> = {
  '#0F766E': 'Teal',
  '#B45309': 'Amber',
  '#4338CA': 'Indigo',
  '#BE185D': 'Raspberry',
  '#047857': 'Green',
  '#9333EA': 'Purple',
  '#0369A1': 'Blue',
  '#A16207': 'Ochre',
};

/** Whole numbers only (bedrooms, guests). */
export function wholeNumber(control: AbstractControl<number | null>): ValidationErrors | null {
  const value = control.value;
  return value === null || Number.isInteger(value)
    ? null
    : { wholeNumber: 'Enter a whole number.' };
}

export interface PropertyFormDefaults {
  timezone: string;
  country: string;
}

export function createPropertyForm(fb: NonNullableFormBuilder, defaults: PropertyFormDefaults) {
  return fb.group({
    name: fb.control('', [Validators.required, Validators.maxLength(PROPERTY_NAME_MAX_LENGTH)]),
    nickname: fb.control('', Validators.maxLength(PROPERTY_LIMITS.nickname)),
    unitType: fb.control<UnitType>('entire_home', Validators.required),
    bedrooms: fb.control<number | null>(null, [
      Validators.min(PROPERTY_LIMITS.bedrooms.min),
      Validators.max(PROPERTY_LIMITS.bedrooms.max),
      wholeNumber,
    ]),
    maxGuests: fb.control<number | null>(null, [
      Validators.min(PROPERTY_LIMITS.maxGuests.min),
      Validators.max(PROPERTY_LIMITS.maxGuests.max),
      wholeNumber,
    ]),
    address: fb.group({
      line1: fb.control('', Validators.maxLength(PROPERTY_LIMITS.line1)),
      city: fb.control('', [Validators.required, Validators.maxLength(PROPERTY_LIMITS.city)]),
      region: fb.control('', Validators.maxLength(PROPERTY_LIMITS.region)),
      postalCode: fb.control('', Validators.maxLength(PROPERTY_LIMITS.postalCode)),
      country: fb.control(defaults.country, Validators.required),
    }),
    timezone: fb.control(defaults.timezone, Validators.required),
    /** `null` lets the API pick the next unused colour. */
    color: fb.control<string | null>(null),
  });
}

export type PropertyForm = ReturnType<typeof createPropertyForm>;
export type PropertyFormValue = ReturnType<PropertyForm['getRawValue']>;

function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** Request body for create (and, as a full replacement of the editable fields, for update). */
export function toPropertyRequest(value: PropertyFormValue): CreatePropertyRequest {
  return {
    name: value.name.trim(),
    nickname: blankToNull(value.nickname),
    unitType: value.unitType,
    bedrooms: value.bedrooms,
    maxGuests: value.maxGuests,
    address: {
      line1: blankToNull(value.address.line1),
      city: value.address.city.trim(),
      region: blankToNull(value.address.region),
      postalCode: blankToNull(value.address.postalCode),
      country: value.address.country,
    },
    timezone: value.timezone,
    ...(value.color ? { color: value.color } : {}),
  };
}

/** Form value for editing an existing property. */
export function fromProperty(property: Property): PropertyFormValue {
  return {
    name: property.name,
    nickname: property.nickname ?? '',
    unitType: property.unitType,
    bedrooms: property.bedrooms,
    maxGuests: property.maxGuests,
    address: {
      line1: property.address.line1 ?? '',
      city: property.address.city,
      region: property.address.region ?? '',
      postalCode: property.address.postalCode ?? '',
      country: property.address.country,
    },
    timezone: property.timezone,
    color: property.color.toUpperCase(),
  };
}

/** The first palette colour no other property uses, or `null` when all are taken. */
export function nextUnusedColor(used: readonly string[]): PropertyColor | null {
  const taken = new Set(used.map((color) => color.toUpperCase()));
  return PROPERTY_COLORS.find((color) => !taken.has(color)) ?? null;
}

/** One-line address: "12 Canal Street, Amsterdam, 1015 AB". */
export function formatAddress(
  address: Property['address'],
  country: (code: string) => string,
): string {
  return [address.line1, address.city, address.region, address.postalCode, country(address.country)]
    .filter((part): part is string => !!part)
    .join(', ');
}
