import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type {
  AuthSession,
  DashboardSummary,
  OnboardingStatus,
  Organization,
  Property,
  Reservation,
  Role,
} from '@stayledger/contracts';
import { SessionStore } from '../../core/auth/session-store';
import { DashboardApi } from '../../core/data/insights-api';
import { OrganizationsApi } from '../../core/data/organizations-api';
import { PropertiesApi } from '../../core/data/properties-api';
import { OrgContext } from '../../core/org/org-context';
import { provideAppIcons } from '../../ui/icons';
import { DashboardPage } from './dashboard-page';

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

const property = {
  id: 'p1',
  name: 'Canal House Loft',
  nickname: 'Canal 2B',
  status: 'active',
  color: '#0F766E',
} as Property;

function stay(overrides: Partial<Reservation>): Reservation {
  return {
    id: 'r1',
    propertyId: 'p1',
    kind: 'reservation',
    status: 'confirmed',
    source: 'ical',
    channel: 'airbnb',
    checkIn: '2026-10-18',
    checkOut: '2026-10-21',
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

const EMPTY_SUMMARY: DashboardSummary = {
  today: '2026-10-18',
  properties: { active: 0, archived: 0 },
  connections: { total: 0, healthy: 0, pending: 0, stale: 0, failing: 0, suspicious: 0, paused: 0 },
  upcomingArrivals: [],
  upcomingDepartures: [],
  inHouseTonight: 0,
  occupancyNext30: { bookedNights: 0, availableNights: 0, ratio: null },
  alerts: { critical: 0, warning: 0, latest: [] },
  conflicts: { open: 0 },
  compliance: { tracked: 0, approaching: 0, atOrOverLimit: 0, missingRegistration: 0 },
  recentActivity: [],
};

const SUMMARY: DashboardSummary = {
  ...EMPTY_SUMMARY,
  properties: { active: 3, archived: 0 },
  connections: { total: 5, healthy: 3, pending: 0, stale: 0, failing: 1, suspicious: 1, paused: 0 },
  upcomingArrivals: [
    stay({ id: 'a1', guestName: 'Maria Lopez', checkIn: '2026-10-18' }),
    stay({ id: 'a2', channel: 'booking_com', checkIn: '2026-10-20', checkOut: '2026-10-22' }),
  ],
  upcomingDepartures: [stay({ id: 'd1', checkIn: '2026-10-15', checkOut: '2026-10-19' })],
  inHouseTonight: 2,
  occupancyNext30: { bookedNights: 56, availableNights: 90, ratio: 0.6222 },
  alerts: {
    critical: 1,
    warning: 2,
    latest: [
      {
        id: 'al1',
        type: 'double_booking',
        severity: 'critical',
        status: 'open',
        title: 'Double booking at Canal 2B',
        message: 'Airbnb and Booking.com both have 20 Oct.',
        propertyId: 'p1',
        connectionId: null,
        conflictId: 'k1',
        acknowledgedBy: null,
        createdAt: '2026-10-18T08:00:00.000Z',
        updatedAt: '2026-10-18T08:00:00.000Z',
        resolvedAt: null,
      },
    ],
  },
  conflicts: { open: 1 },
  compliance: { tracked: 2, approaching: 1, atOrOverLimit: 0, missingRegistration: 1 },
  recentActivity: [
    {
      id: 'e1',
      type: 'reservation.imported',
      actor: { type: 'system' },
      summary: 'New Airbnb reservation at Canal 2B',
      propertyId: 'p1',
      entity: { type: 'reservation', id: 'a1' },
      createdAt: '2026-10-18T07:00:00.000Z',
    },
  ],
};

const INCOMPLETE_SETUP: OnboardingStatus = {
  essentialsComplete: false,
  steps: [
    { key: 'property', done: true },
    { key: 'channel', done: true },
    { key: 'export', done: false },
    { key: 'compliance', done: false },
    { key: 'team', done: false },
  ],
};

interface Mocks {
  summary: ReturnType<typeof vi.fn>;
  onboarding: ReturnType<typeof vi.fn>;
  loadDemoData: ReturnType<typeof vi.fn>;
  get: ReturnType<typeof vi.fn>;
}

async function render(
  role: Role,
  mocks: Partial<Mocks>,
  options: { settle?: boolean } = {},
): Promise<ComponentFixture<DashboardPage>> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideAppIcons(),
      { provide: DashboardApi, useValue: { summary: mocks.summary } },
      {
        provide: OrganizationsApi,
        useValue: {
          onboarding:
            mocks.onboarding ??
            vi.fn().mockResolvedValue({ ...INCOMPLETE_SETUP, essentialsComplete: true }),
          loadDemoData: mocks.loadDemoData ?? vi.fn(),
          get: mocks.get ?? vi.fn().mockResolvedValue(organization),
        },
      },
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
  TestBed.inject(SessionStore).set(session(role));
  TestBed.inject(OrgContext).set(organization);
  const fixture = TestBed.createComponent(DashboardPage);
  // A pending request keeps the app unstable, so the loading state is only rendered once.
  if (options.settle === false) fixture.detectChanges();
  else await fixture.whenStable();
  return fixture;
}

async function renderElement(role: Role, mocks: Partial<Mocks>): Promise<HTMLElement> {
  return (await render(role, mocks)).nativeElement as HTMLElement;
}

function text(element: HTMLElement): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ');
}

describe('DashboardPage', () => {
  it('greets the member and shows a skeleton while loading', async () => {
    const fixture = await render(
      'owner',
      { summary: vi.fn(() => new Promise(() => undefined)) },
      { settle: false },
    );
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toMatch(
      /^Good (morning|afternoon|evening), Maria$/,
    );
    expect(text(element)).toContain('Canal Ways');
    expect(element.querySelector('app-dashboard-skeleton')?.getAttribute('aria-busy')).toBe('true');
    expect(text(element)).toContain('Loading dashboard…');
  });

  it('invites an empty workspace to add a property or load demo data', async () => {
    const loadDemoData = vi
      .fn()
      .mockResolvedValue({ properties: 3, connections: 6, reservations: 40 });
    const summary = vi.fn().mockResolvedValue(EMPTY_SUMMARY);
    const fixture = await render('owner', { summary, loadDemoData });
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h2')?.textContent).toContain('Add your first property');
    const add = Array.from(element.querySelectorAll('a')).find((a) =>
      a.textContent?.includes('Add your first property'),
    );
    expect(add?.getAttribute('href')).toBe(`/app/${ORG_ID}/properties/new`);
    expect(text(element)).not.toContain('New reservation');

    const demo = Array.from(element.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Load demo data'),
    )!;
    demo.click();
    await fixture.whenStable();
    expect(loadDemoData).toHaveBeenCalledWith(ORG_ID);
    expect(summary).toHaveBeenCalledTimes(2);
  });

  it('asks viewers of an empty workspace to contact an admin', async () => {
    const element = await renderElement('viewer', {
      summary: vi.fn().mockResolvedValue(EMPTY_SUMMARY),
    });
    expect(text(element)).toContain('Ask a workspace owner or admin to add the first property.');
    expect(text(element)).not.toContain('Load demo data');
  });

  it('shows figures, alerts, movements, calendar health, compliance and activity', async () => {
    const element = await renderElement('manager', { summary: vi.fn().mockResolvedValue(SUMMARY) });
    const content = text(element);

    const stats = Array.from(element.querySelectorAll('app-stat')).map((stat) =>
      Array.from(stat.querySelectorAll('p'))
        .map((p) => p.textContent?.trim())
        .join(' '),
    );
    expect(stats[0]).toContain('In house tonight 2');
    expect(stats[1]).toContain('Arrivals, next 7 days 2');
    expect(stats[2]).toContain('Occupancy, next 30 days 62%');
    expect(stats[2]).toContain('blocked dates excluded');
    expect(stats[3]).toContain('Open alerts 3');
    expect(stats[3]).toContain('1 critical · 2 warnings');

    expect(content).toContain('1 open conflict');
    expect(content).toContain('Double booking at Canal 2B');
    expect(content).toContain('Maria Lopez');
    expect(content).toContain('Guest name unknown');
    expect(content).toContain('Today');
    expect(content).toContain('Canal 2B');
    expect(content).toContain('2 calendars need attention');
    expect(content).toContain('Failing');
    expect(content).toContain('Missing registration');
    expect(content).toContain('New Airbnb reservation at Canal 2B');
    expect(content).toContain('New reservation');

    const arrival = element.querySelector(`a[href="/app/${ORG_ID}/reservations/a1"]`);
    expect(arrival).not.toBeNull();
    const conflicts = element.querySelector(`a[href="/app/${ORG_ID}/alerts/conflicts"]`);
    expect(conflicts?.textContent).toContain('1 open conflict');
  });

  it('shows a setup banner while the essentials are incomplete', async () => {
    const element = await renderElement('owner', {
      summary: vi.fn().mockResolvedValue(SUMMARY),
      onboarding: vi.fn().mockResolvedValue(INCOMPLETE_SETUP),
    });
    expect(text(element)).toContain('Finish setting up Canal Ways');
    expect(text(element)).toContain('2 of 3 essentials done');
    const link = Array.from(element.querySelectorAll('a')).find((a) =>
      a.textContent?.includes('Continue setup'),
    );
    expect(link?.getAttribute('href')).toBe(`/app/${ORG_ID}/setup`);
  });

  it('hides write actions from viewers', async () => {
    const element = await renderElement('viewer', { summary: vi.fn().mockResolvedValue(SUMMARY) });
    expect(text(element)).not.toContain('New reservation');
  });

  it('offers a retry when the summary fails', async () => {
    const summary = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(SUMMARY);
    const fixture = await render('owner', { summary });
    const element = fixture.nativeElement as HTMLElement;
    expect(text(element)).toContain('The dashboard could not be loaded');
    const retry = Array.from(element.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Try again'),
    )!;
    retry.click();
    await fixture.whenStable();
    expect(summary).toHaveBeenCalledTimes(2);
    expect(text(element)).toContain('In house tonight');
  });
});
