import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { AuthSession, Organization, Property, Reservation, Role } from '@stayledger/contracts';
import { SessionStore } from '../../core/auth/session-store';
import { PropertiesApi } from '../../core/data/properties-api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { provideAppIcons } from '../../ui/icons';
import { RESERVATIONS_ROUTES } from './reservations.routes';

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

function session(role: Role): AuthSession {
  return {
    user: {
      id: 'u1',
      email: 'maria@example.com',
      name: 'Maria Lopez',
      emailVerified: true,
      isPlatformAdmin: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    memberships: [
      { organizationId: ORG_ID, organizationName: 'Canal Ways', organizationSlug: 'canal', role },
    ],
  };
}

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

const page = (items: Reservation[]) => ({ items, page: 1, pageSize: 25, total: items.length });

async function start(
  api: Partial<Record<keyof ReservationsApi, unknown>>,
  url: string,
  role: Role = 'manager',
) {
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      provideRouter(
        [{ path: 'app/:orgId/reservations', children: RESERVATIONS_ROUTES }],
        withComponentInputBinding(),
      ),
      { provide: ReservationsApi, useValue: api },
      {
        provide: PropertiesApi,
        useValue: {
          list: vi.fn((_orgId: string, query: { status?: string }) =>
            Promise.resolve(
              query.status === 'archived' ? page([]) : { ...page([]), items: [property], total: 1 },
            ),
          ),
          get: vi.fn().mockResolvedValue(property),
        },
      },
    ],
  });
  TestBed.inject(SessionStore).set(session(role));
  TestBed.inject(OrgContext).set(organization);
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

const text = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ');

describe('Reservations list', () => {
  it('lists reservations with property, platform, source, status and conflicts', async () => {
    const list = vi.fn().mockResolvedValue(
      page([
        reservation(),
        reservation({
          id: 'r2',
          source: 'ical',
          channel: 'airbnb',
          guestName: null,
          feedSummary: 'Reserved',
          openConflictIds: ['k1'],
        }),
      ]),
    );
    const harness = await start({ list }, `/app/${ORG_ID}/reservations?status=confirmed&page=1`);
    const element = harness.routeNativeElement as HTMLElement;

    expect(list).toHaveBeenCalledWith(ORG_ID, {
      page: 1,
      pageSize: 25,
      sort: 'checkIn',
      status: 'confirmed',
    });
    const rows = Array.from(element.querySelectorAll('tbody tr')).map(text);
    expect(rows[0]).toContain('12–15 Nov 2026');
    expect(rows[0]).toContain('Canal 2B');
    expect(rows[0]).toContain('Maria Lopez');
    expect(rows[0]).toContain('Manual');
    expect(rows[0]).toContain('Confirmed');
    expect(rows[1]).toContain('Imported · Airbnb');
    expect(rows[1]).toContain('Reserved');
    expect(rows[1]).toContain('1 conflict');
    expect(element.querySelector('th[aria-sort="ascending"]')).not.toBeNull();
  });

  it('opens the detail page when a row is clicked', async () => {
    const harness = await start(
      {
        list: vi.fn().mockResolvedValue(page([reservation()])),
        get: vi.fn().mockResolvedValue(reservation()),
      },
      `/app/${ORG_ID}/reservations`,
    );
    const cell = (harness.routeNativeElement as HTMLElement).querySelector<HTMLElement>(
      'tbody td',
    )!;
    cell.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(`/app/${ORG_ID}/reservations/r1`);
  });

  it('tells "nothing yet" apart from "nothing matches"', async () => {
    const empty = await start(
      { list: vi.fn().mockResolvedValue(page([])) },
      `/app/${ORG_ID}/reservations`,
    );
    expect(text(empty.routeNativeElement as HTMLElement)).toContain('No reservations yet');
    TestBed.resetTestingModule();

    const filtered = await start(
      { list: vi.fn().mockResolvedValue(page([])) },
      `/app/${ORG_ID}/reservations?search=nobody`,
    );
    const element = filtered.routeNativeElement as HTMLElement;
    expect(text(element)).toContain('No reservations match these filters.');
    Array.from(element.querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Clear filters')!
      .click();
    await filtered.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(`/app/${ORG_ID}/reservations`);
  });
});

describe('Reservation detail', () => {
  it('shows a friendly not-found state', async () => {
    const get = vi.fn().mockRejectedValue(
      new HttpErrorResponse({
        status: 404,
        error: { type: 'about:blank', title: 'Not found', status: 404, code: 'not_found' },
      }),
    );
    const harness = await start({ get }, `/app/${ORG_ID}/reservations/missing`);
    const element = harness.routeNativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Reservation not found');
    expect(text(element)).toContain('Back to reservations');
  });

  it('shows a manual entry with its panels and actions', async () => {
    const harness = await start(
      { get: vi.fn().mockResolvedValue(reservation()) },
      `/app/${ORG_ID}/reservations/r1`,
    );
    const element = harness.routeNativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('12–15 Nov 2026 at Canal House Loft');
    expect(text(element)).toContain('Entered manually');
    expect(text(element)).toContain('No open conflicts');
    expect(text(element)).toContain('More actions');
    expect(element.querySelector('button')?.textContent?.trim()).toBe('Edit');
  });

  it('lets members classify a Booking.com entry as a closure', async () => {
    const entry = reservation({ source: 'ical', channel: 'booking_com', guestName: null });
    const update = vi.fn().mockResolvedValue({ ...entry, kind: 'block', classifiedByMember: true });
    const harness = await start(
      { get: vi.fn().mockResolvedValue(entry), update },
      `/app/${ORG_ID}/reservations/r1`,
    );
    const element = harness.routeNativeElement as HTMLElement;

    expect(text(element)).toContain('Booking or closure?');
    expect(text(element)).not.toContain('More actions');
    Array.from(element.querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Mark as a closure')!
      .click();
    await harness.fixture.whenStable();
    expect(update).toHaveBeenCalledWith(ORG_ID, 'r1', { kind: 'block' });
  });

  it('hides write actions from viewers', async () => {
    const harness = await start(
      { get: vi.fn().mockResolvedValue(reservation({ source: 'ical', channel: 'booking_com' })) },
      `/app/${ORG_ID}/reservations/r1`,
      'viewer',
    );
    const element = harness.routeNativeElement as HTMLElement;
    expect(text(element)).not.toContain('Edit');
    expect(text(element)).not.toContain('Mark as a closure');
  });
});
