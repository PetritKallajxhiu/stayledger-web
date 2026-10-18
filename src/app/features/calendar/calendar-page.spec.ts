import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type {
  AuthSession,
  CalendarResponse,
  Organization,
  Reservation,
} from '@stayledger/contracts';
import { SessionStore } from '../../core/auth/session-store';
import { PropertiesApi } from '../../core/data/properties-api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { provideAppIcons } from '../../ui/icons';
import { CalendarPage } from './calendar-page';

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

const session: AuthSession = {
  user: {
    id: 'u1',
    email: 'maria@example.com',
    name: 'Maria Lopez',
    emailVerified: true,
    isPlatformAdmin: false,
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  memberships: [
    {
      organizationId: ORG_ID,
      organizationName: 'Canal Ways',
      organizationSlug: 'canal',
      role: 'manager',
    },
  ],
};

function entry(overrides: Partial<Reservation> & Pick<Reservation, 'id'>): Reservation {
  return {
    propertyId: 'p1',
    kind: 'reservation',
    status: 'confirmed',
    source: 'ical',
    channel: 'airbnb',
    checkIn: '2026-11-12',
    checkOut: '2026-11-15',
    nights: 3,
    guestName: null,
    guestCount: null,
    externalRef: null,
    feedSummary: 'Reserved',
    notes: null,
    blockReason: null,
    connectionId: 'c1',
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

const RESPONSE: CalendarResponse = {
  from: '2026-11-09',
  to: '2026-11-24',
  properties: [
    {
      id: 'p1',
      name: 'Canal House Loft',
      nickname: 'Canal 2B',
      color: '#0F766E',
      timezone: 'Europe/Amsterdam',
    },
    {
      id: 'p2',
      name: 'Shoreditch Loft',
      nickname: null,
      color: '#B45309',
      timezone: 'Europe/London',
    },
  ],
  entries: [
    entry({ id: 'a', openConflictIds: ['k1'] }),
    entry({
      id: 'b',
      channel: 'booking_com',
      checkIn: '2026-11-14',
      checkOut: '2026-11-16',
      nights: 2,
      openConflictIds: ['k1'],
    }),
    entry({
      id: 'c',
      propertyId: 'p2',
      source: 'manual',
      channel: 'direct',
      guestName: 'Sam Lee',
      checkIn: '2026-11-13',
      checkOut: '2026-11-14',
      nights: 1,
    }),
  ],
  conflicts: [
    {
      id: 'k1',
      propertyId: 'p1',
      type: 'double_booking',
      severity: 'critical',
      status: 'open',
      reservationIds: ['a', 'b'],
      channels: ['airbnb', 'booking_com'],
      overlapStart: '2026-11-14',
      overlapEnd: '2026-11-15',
      nights: 1,
      detectedAt: '2026-10-18T10:00:00.000Z',
      resolvedAt: null,
    },
  ],
};

async function start(calendar: ReturnType<typeof vi.fn>, url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      provideRouter([{ path: 'app/:orgId/calendar', component: CalendarPage }]),
      { provide: ReservationsApi, useValue: { calendar } },
      {
        provide: PropertiesApi,
        useValue: {
          list: vi.fn().mockResolvedValue({ items: [], page: 1, pageSize: 100, total: 0 }),
        },
      },
    ],
  });
  TestBed.inject(SessionStore).set(session);
  TestBed.inject(OrgContext).set(organization);
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

const bars = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLButtonElement>('button.bar'));

describe('CalendarPage', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  it('loads the window from the URL and draws one row per property with described bars', async () => {
    const calendar = vi.fn().mockResolvedValue(RESPONSE);
    const harness = await start(calendar, `/app/${ORG_ID}/calendar?start=2026-11-10&days=14`);
    const element = harness.routeNativeElement as HTMLElement;

    expect(calendar).toHaveBeenCalledWith(ORG_ID, {
      from: '2026-11-09',
      to: '2026-11-24',
      propertyIds: undefined,
    });
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('10–23 Nov 2026');
    expect(element.querySelectorAll('li[data-row]')).toHaveLength(2);
    expect(bars(element).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Airbnb reservation, Canal House Loft, 12 to 15 November, 3 nights, imported, 1 conflict',
      'Booking.com reservation, Canal House Loft, 14 to 16 November, 2 nights, imported, 1 conflict',
      'Direct reservation, guest Sam Lee, Shoreditch Loft, 13 to 14 November, 1 night, manual entry',
    ]);
    expect(bars(element)[1]?.style.gridRow).toBe('2');
    expect(element.querySelectorAll('li[data-row] .conflict')).toHaveLength(1);
    expect(element.querySelector('app-calendar-legend')?.textContent).toContain('Booking.com');
  });

  it('moves by a whole window and keeps the zoom in the URL', async () => {
    const calendar = vi.fn().mockResolvedValue(RESPONSE);
    const harness = await start(calendar, `/app/${ORG_ID}/calendar?start=2026-11-10&days=14`);
    const element = harness.routeNativeElement as HTMLElement;

    element.querySelector<HTMLButtonElement>('button[aria-label="Next 14 days"]')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe(`/app/${ORG_ID}/calendar?start=2026-11-24&days=14`);
    expect(calendar).toHaveBeenLastCalledWith(ORG_ID, {
      from: '2026-11-23',
      to: '2026-12-08',
      propertyIds: undefined,
    });
  });

  it('moves focus between bars with the arrow keys', async () => {
    const harness = await start(
      vi.fn().mockResolvedValue(RESPONSE),
      `/app/${ORG_ID}/calendar?start=2026-11-10&days=14`,
    );
    const [first, second, third] = bars(harness.routeNativeElement as HTMLElement);
    first!.focus();
    first!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(second);
    second!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(third);
    third!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(first);
  });

  it('opens the entry details with its conflict and links', async () => {
    const harness = await start(
      vi.fn().mockResolvedValue(RESPONSE),
      `/app/${ORG_ID}/calendar?start=2026-11-10&days=14`,
    );
    bars(harness.routeNativeElement as HTMLElement)[0]!.click();
    await harness.fixture.whenStable();
    const drawer = document.querySelector('[role="dialog"]')!;
    expect(drawer.getAttribute('aria-label')).toBe('Airbnb reservation details');
    expect(drawer.textContent).toContain(
      'Double booking with Booking.com reservation (14–16 Nov 2026)',
    );
    expect(drawer.querySelector(`a[href="/app/${ORG_ID}/reservations/a"]`)).not.toBeNull();
    expect(drawer.textContent).toContain('Guest name unknown');
  });

  it('invites a workspace without properties to add one', async () => {
    const harness = await start(
      vi.fn().mockResolvedValue({ ...RESPONSE, properties: [], entries: [], conflicts: [] }),
      `/app/${ORG_ID}/calendar`,
    );
    const element = harness.routeNativeElement as HTMLElement;
    expect(element.textContent).toContain('No properties yet');
    expect(element.querySelector(`a[href="/app/${ORG_ID}/properties/new"]`)).not.toBeNull();
  });

  it('says so when the window has no entries', async () => {
    const harness = await start(
      vi.fn().mockResolvedValue({ ...RESPONSE, entries: [], conflicts: [] }),
      `/app/${ORG_ID}/calendar?start=2026-11-10&days=14`,
    );
    expect((harness.routeNativeElement as HTMLElement).textContent).toContain(
      'No stays or blocked dates from 10–23 Nov 2026.',
    );
  });
});
