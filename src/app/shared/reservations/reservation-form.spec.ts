import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Organization, Property, Reservation } from '@stayledger/contracts';
import { PropertiesApi } from '../../core/data/properties-api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { DialogService } from '../../ui/dialog';
import { provideAppIcons } from '../../ui/icons';
import { openReservationForm } from './reservation-form';

const ORG_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';

const organization = {
  id: ORG_ID,
  name: 'Canal Ways',
  slug: 'canal',
  timezone: 'Europe/Amsterdam',
  country: 'NL',
  hasDemoData: false,
  createdAt: '2026-10-01T00:00:00.000Z',
} as Organization;

const property = {
  id: 'p1',
  name: 'Canal House Loft',
  nickname: 'Canal 2B',
  status: 'active',
  color: '#0F766E',
  timezone: 'Europe/Amsterdam',
} as Property;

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
    guestName: null,
    guestCount: null,
    externalRef: null,
    feedSummary: null,
    notes: null,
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

const settle = () => TestBed.inject(ApplicationRef).whenStable();
const overlay = () => document.querySelector<HTMLElement>('.cdk-overlay-container')!;

function control<T extends HTMLElement>(label: string): T | null {
  const match = Array.from(overlay().querySelectorAll('label')).find(
    (l) => l.textContent?.replace('*', '').trim() === label,
  );
  const id = match?.getAttribute('for');
  return id ? (document.getElementById(id) as T | null) : null;
}

function radio(label: string): HTMLInputElement {
  const match = Array.from(overlay().querySelectorAll('label')).find((l) =>
    l.textContent?.trim().startsWith(label),
  );
  const input = match?.querySelector<HTMLInputElement>('input[type="radio"]');
  if (!input) throw new Error(`No radio "${label}"`);
  return input;
}

function type(element: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  element.value = value;
  element.dispatchEvent(new Event('input'));
}

function button(label: string): HTMLButtonElement {
  const match = Array.from(overlay().querySelectorAll('button')).find(
    (b) => b.textContent?.trim() === label,
  );
  if (!match) throw new Error(`No button "${label}"`);
  return match;
}

function heading(): string {
  return overlay().querySelector('h2')?.textContent?.trim() ?? '';
}

describe('openReservationForm', () => {
  let api: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { create: vi.fn(), update: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideAppIcons(),
        { provide: ReservationsApi, useValue: api },
        {
          provide: PropertiesApi,
          useValue: {
            list: vi.fn((_orgId: string, query: { status?: string }) =>
              Promise.resolve(
                query.status === 'archived'
                  ? { items: [], page: 1, pageSize: 100, total: 0 }
                  : { items: [property], page: 1, pageSize: 100, total: 1 },
              ),
            ),
          },
        },
      ],
    });
    TestBed.inject(OrgContext).set(organization);
  });

  afterEach(() => overlay()?.replaceChildren());

  /** Opens the dialog and waits for it to render; `closed` settles when it closes. */
  async function open(data: { propertyId?: string; reservation?: Reservation }) {
    const closed = openReservationForm(TestBed.inject(DialogService), { orgId: ORG_ID, ...data });
    await settle();
    return { closed };
  }

  it('creates a manual reservation with every field available', async () => {
    const saved = reservation({ id: 'new' });
    api.create.mockResolvedValue(saved);
    const { closed } = await open({ propertyId: 'p1' });

    expect(heading()).toBe('New reservation');
    expect(control<HTMLSelectElement>('Property')?.disabled).toBe(false);
    expect(control('Booked through')).not.toBeNull();
    expect(control('Guest name')).not.toBeNull();
    expect(control('Booking reference')).not.toBeNull();
    expect(control('Reason')).toBeNull();

    type(control<HTMLInputElement>('Check-in')!, '2026-11-12');
    type(control<HTMLInputElement>('Check-out')!, '2026-11-15');
    type(control<HTMLInputElement>('Guest name')!, 'Maria Lopez');
    await settle();
    expect(overlay().textContent).toContain('3 nights · 12–15 Nov 2026');

    button('Add reservation').click();
    await settle();
    expect(api.create).toHaveBeenCalledWith(ORG_ID, {
      propertyId: 'p1',
      kind: 'reservation',
      channel: 'direct',
      status: 'confirmed',
      checkIn: '2026-11-12',
      checkOut: '2026-11-15',
      guestName: 'Maria Lopez',
      guestCount: null,
      externalRef: null,
      notes: null,
    });
    await expect(closed).resolves.toBe(saved);
  });

  it('swaps channel and guest fields for a reason when blocking dates', async () => {
    await open({ propertyId: 'p1' });
    radio('Blocked dates').click();
    await settle();

    expect(heading()).toBe('Block dates');
    expect(control('Reason')).not.toBeNull();
    expect(control('Booked through')).toBeNull();
    expect(control('Guest name')).toBeNull();
    expect(button('Add blocked dates')).toBeTruthy();
  });

  it('blocks submission when check-out is not after check-in', async () => {
    await open({ propertyId: 'p1' });
    type(control<HTMLInputElement>('Check-in')!, '2026-11-15');
    type(control<HTMLInputElement>('Check-out')!, '2026-11-15');
    button('Add reservation').click();
    await settle();

    expect(api.create).not.toHaveBeenCalled();
    expect(overlay().textContent).toContain('Check-out must be after check-in.');
  });

  it('limits an imported entry to guest details and notes', async () => {
    await open({ reservation: reservation({ source: 'ical', channel: 'airbnb' }) });

    expect(heading()).toBe('Edit imported entry');
    expect(overlay().textContent).toContain('Dates and status come from the Airbnb calendar feed');
    expect(control<HTMLSelectElement>('Property')?.disabled).toBe(true);
    expect(control('Check-in')).toBeNull();
    expect(control('Booked through')).toBeNull();
    expect(control('Booking reference')).toBeNull();
    expect(control('Guest name')).not.toBeNull();
    expect(control('Guests')).not.toBeNull();
    expect(control('Notes')).not.toBeNull();
    expect(overlay().textContent).not.toContain('What is this entry?');
  });

  it('lets a date-only platform entry be reclassified as a closure', async () => {
    const entry = reservation({ source: 'ical', channel: 'booking_com' });
    api.update.mockResolvedValue({ ...entry, kind: 'block' });
    await open({ reservation: entry });

    expect(overlay().textContent).toContain('What is this entry?');
    expect(overlay().textContent).toContain('Your choice is kept when the calendar syncs again.');
    radio('This is a closure').click();
    await settle();
    expect(control('Guest name')).toBeNull();
    type(control<HTMLTextAreaElement>('Notes')!, 'Painting the hallway');

    button('Save changes').click();
    await settle();
    expect(api.update).toHaveBeenCalledWith(ORG_ID, 'r1', {
      kind: 'block',
      notes: 'Painting the hallway',
    });
  });

  it('shows the API’s field errors next to the fields', async () => {
    api.update.mockRejectedValue(
      new HttpErrorResponse({
        status: 400,
        error: {
          type: 'about:blank',
          title: 'Validation failed',
          status: 400,
          code: 'validation_failed',
          detail: 'The dates are invalid.',
          errors: [{ field: 'checkOut', message: 'A stay can be at most 365 nights.' }],
        },
      }),
    );
    await open({ reservation: reservation() });
    button('Save changes').click();
    await settle();

    const checkOut = control<HTMLInputElement>('Check-out')!;
    expect(checkOut.getAttribute('aria-invalid')).toBe('true');
    expect(overlay().textContent).toContain('A stay can be at most 365 nights.');
    expect(overlay().querySelector('[role="alert"]')?.textContent).toContain(
      'The dates are invalid.',
    );
  });
});
