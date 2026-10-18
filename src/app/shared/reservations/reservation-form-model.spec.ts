import { FormControl, FormGroup } from '@angular/forms';
import type { Reservation } from '@stayledger/contracts';
import {
  editableFields,
  formModeFor,
  initialFormValue,
  integerValidator,
  type ReservationFormValue,
  stayDatesValidator,
  stayNights,
  toCreateRequest,
  toFormFieldErrors,
  toUpdateRequest,
} from './reservation-form-model';

function reservation(overrides: Partial<Reservation> = {}): Reservation {
  return {
    id: 'r1',
    propertyId: 'p1',
    kind: 'reservation',
    status: 'confirmed',
    source: 'manual',
    channel: 'direct',
    checkIn: '2026-11-12',
    checkOut: '2026-11-15',
    nights: 3,
    guestName: 'Maria Lopez',
    guestCount: 2,
    externalRef: 'ABC123',
    feedSummary: null,
    notes: 'Late arrival',
    blockReason: null,
    connectionId: null,
    cancelledAt: null,
    cancellationReason: null,
    firstSeenAt: null,
    lastSeenAt: null,
    openConflictIds: [],
    classifiedByMember: false,
    echo: false,
    createdAt: '2026-10-01T10:00:00.000Z',
    updatedAt: '2026-10-01T10:00:00.000Z',
    ...overrides,
  };
}

function value(overrides: Partial<ReservationFormValue> = {}): ReservationFormValue {
  return {
    propertyId: 'p1',
    kind: 'reservation',
    channel: 'direct',
    checkIn: '2026-11-12',
    checkOut: '2026-11-15',
    status: 'confirmed',
    guestName: '  Maria Lopez ',
    guestCount: 2,
    externalRef: '',
    blockReason: 'owner_stay',
    notes: '',
    ...overrides,
  };
}

function stayErrors(checkIn: string, checkOut: string) {
  const group = new FormGroup(
    { checkIn: new FormControl(checkIn), checkOut: new FormControl(checkOut) },
    { validators: stayDatesValidator },
  );
  return group.errors;
}

describe('stay date validation', () => {
  it('accepts a stay of at least one night', () => {
    expect(stayErrors('2026-11-12', '2026-11-13')).toBeNull();
    expect(stayNights('2026-11-12', '2026-11-15')).toBe(3);
  });

  it('requires check-out after check-in', () => {
    expect(stayErrors('2026-11-12', '2026-11-12')).toEqual({ dateOrder: true });
    expect(stayErrors('2026-11-12', '2026-11-10')).toEqual({ dateOrder: true });
    expect(stayNights('2026-11-12', '2026-11-12')).toBeNull();
  });

  it('caps a stay at 365 nights', () => {
    expect(stayErrors('2026-01-01', '2027-01-01')).toBeNull();
    expect(stayErrors('2026-01-01', '2027-01-02')).toEqual({
      maxNights: { max: 365, actual: 366 },
    });
  });

  it('leaves incomplete dates to the required validators', () => {
    expect(stayErrors('', '2026-11-13')).toBeNull();
    expect(stayNights('2026-11-12', '')).toBeNull();
  });

  it('only accepts whole guest counts', () => {
    expect(integerValidator(new FormControl(2))).toBeNull();
    expect(integerValidator(new FormControl(null))).toBeNull();
    expect(integerValidator(new FormControl(1.5))).toEqual({ integer: true });
  });
});

describe('editable fields', () => {
  it('lets a new reservation set its channel, status and guest details, but not a block reason', () => {
    const fields = editableFields('create', 'reservation');
    expect([...fields].sort()).toEqual(
      [
        'propertyId',
        'kind',
        'stay',
        'channel',
        'status',
        'guestName',
        'guestCount',
        'externalRef',
        'notes',
      ].sort(),
    );
  });

  it('gives blocks a reason instead of a channel and guest details', () => {
    const fields = editableFields('create', 'block');
    expect(fields.has('blockReason')).toBe(true);
    expect(fields.has('channel')).toBe(false);
    expect(fields.has('guestName')).toBe(false);
    expect(fields.has('status')).toBe(false);
  });

  it('keeps the property of an existing manual entry and the status of a cancelled one', () => {
    expect(editableFields('manual', 'reservation', reservation()).has('propertyId')).toBe(false);
    expect(
      editableFields('manual', 'reservation', reservation({ status: 'cancelled' })).has('status'),
    ).toBe(false);
  });

  it('limits imported entries to guest details and notes', () => {
    const airbnb = reservation({ source: 'ical', channel: 'airbnb' });
    expect([...editableFields('imported', 'reservation', airbnb)].sort()).toEqual(
      ['guestCount', 'guestName', 'notes'].sort(),
    );
  });

  it('lets members classify entries from date-only platforms as booking or closure', () => {
    const booking = reservation({ source: 'ical', channel: 'booking_com', kind: 'block' });
    expect(editableFields('imported', 'block', booking)).toEqual(new Set(['notes', 'kind']));
    expect(editableFields('imported', 'reservation', booking).has('guestName')).toBe(true);
  });
});

describe('form mode and initial values', () => {
  it('derives the mode from the entry', () => {
    expect(formModeFor(undefined)).toBe('create');
    expect(formModeFor(reservation())).toBe('manual');
    expect(formModeFor(reservation({ source: 'demo' }))).toBe('imported');
  });

  it('preselects the given property for a new entry', () => {
    expect(initialFormValue({ propertyId: 'p9' })).toMatchObject({
      propertyId: 'p9',
      kind: 'reservation',
      channel: 'direct',
      status: 'confirmed',
    });
  });

  it('fills the form from an existing entry', () => {
    expect(initialFormValue({ reservation: reservation({ status: 'cancelled' }) })).toMatchObject({
      propertyId: 'p1',
      checkIn: '2026-11-12',
      guestName: 'Maria Lopez',
      status: 'confirmed',
    });
  });
});

describe('requests', () => {
  it('sends a reservation with its channel, trimmed guest name and nulls for blanks', () => {
    expect(toCreateRequest({ ...value(), propertyId: 'p1' })).toEqual({
      propertyId: 'p1',
      kind: 'reservation',
      checkIn: '2026-11-12',
      checkOut: '2026-11-15',
      notes: null,
      channel: 'direct',
      status: 'confirmed',
      guestName: 'Maria Lopez',
      guestCount: 2,
      externalRef: null,
    });
  });

  it('sends a block with its reason and without channel or guest details', () => {
    expect(toCreateRequest({ ...value({ kind: 'block' }), propertyId: 'p1' })).toEqual({
      propertyId: 'p1',
      kind: 'block',
      checkIn: '2026-11-12',
      checkOut: '2026-11-15',
      notes: null,
      blockReason: 'owner_stay',
    });
  });

  it('updates every editable field of a manual entry, without its unchanged kind', () => {
    expect(toUpdateRequest(value({ notes: 'Early check-in' }), reservation())).toEqual({
      channel: 'direct',
      checkIn: '2026-11-12',
      checkOut: '2026-11-15',
      status: 'confirmed',
      guestName: 'Maria Lopez',
      guestCount: 2,
      externalRef: null,
      notes: 'Early check-in',
    });
  });

  it('sends only enrichment fields for an imported entry', () => {
    const airbnb = reservation({ source: 'ical', channel: 'airbnb' });
    expect(toUpdateRequest(value({ channel: 'vrbo', checkIn: '2026-01-01' }), airbnb)).toEqual({
      guestName: 'Maria Lopez',
      guestCount: 2,
      notes: null,
    });
  });

  it('sends the new kind when a date-only entry is reclassified as a closure', () => {
    const booking = reservation({ source: 'ical', channel: 'booking_com' });
    expect(toUpdateRequest(value({ kind: 'block', notes: 'Painting' }), booking)).toEqual({
      kind: 'block',
      notes: 'Painting',
    });
  });

  it('maps API date errors onto the nested stay controls', () => {
    expect(
      toFormFieldErrors([
        { field: 'checkOut', message: 'Check-out must be after check-in.' },
        { field: 'guestName', message: 'Too long.' },
      ]),
    ).toEqual([
      { field: 'stay.checkOut', message: 'Check-out must be after check-in.' },
      { field: 'guestName', message: 'Too long.' },
    ]);
  });
});
