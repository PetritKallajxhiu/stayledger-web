import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { AuthSession, Organization, Role } from '@stayledger/contracts';
import { SessionStore } from '../core/auth/session-store';
import { OrgContext } from '../core/org/org-context';
import { provideAppIcons } from '../ui/icons';
import { AppShell } from './app-shell';
import { AppTitleStrategy, composeTitle } from './title-strategy';

@Component({ template: '<h1>Dashboard page</h1>' })
class DashboardStub {}

@Component({
  template: `<h1>Calendar page</h1>
    <a id="in-page" href="#">Week view</a>`,
})
class CalendarStub {}

const ORG_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';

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

const organization: Organization = {
  id: ORG_ID,
  name: 'Canal Ways',
  slug: 'canal',
  timezone: 'Europe/Amsterdam',
  country: 'NL',
  plan: {
    tier: 'trial',
    name: 'Trial',
    trialEndsAt: null,
    entitlements: {
      maxProperties: 25,
      maxMembers: 10,
      complianceTracking: true,
      limitEnforcement: true,
      minSyncIntervalMinutes: 10,
    },
    usage: { properties: 3, members: 1 },
  },
  hasDemoData: true,
  createdAt: '2026-10-01T00:00:00.000Z',
};

async function start(role: Role): Promise<RouterTestingHarness> {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideAppIcons(),
      provideRouter([
        {
          path: 'app/:orgId',
          component: AppShell,
          children: [
            { path: 'dashboard', component: DashboardStub },
            { path: 'calendar', component: CalendarStub },
            { path: 'properties', component: CalendarStub, title: 'Add property' },
          ],
        },
      ]),
      { provide: TitleStrategy, useClass: AppTitleStrategy },
    ],
  });
  TestBed.inject(SessionStore).set(session(role));
  TestBed.inject(OrgContext).set(organization);
  return RouterTestingHarness.create(`/app/${ORG_ID}/dashboard`);
}

async function render(role: Role): Promise<HTMLElement> {
  const harness = await start(role);
  return harness.routeNativeElement as HTMLElement;
}

describe('AppShell', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('renders the landmarks, navigation and current page', async () => {
    const element = await render('owner');
    expect(element.querySelector('main#main-content h1')?.textContent).toBe('Dashboard page');
    const nav = element.querySelector('nav[aria-label="Main"]')!;
    const links = Array.from(nav.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).toEqual([
      'Dashboard',
      'Calendar',
      'Reservations',
      'Properties',
      'Integrations',
      'Compliance',
      'Alerts',
      'Setup guide',
      'Settings',
    ]);
    const current = nav.querySelector('a[aria-current="page"]');
    expect(current?.getAttribute('href')).toBe(`/app/${ORG_ID}/dashboard`);
    expect(element.textContent).toContain('Canal Ways');
    expect(element.textContent).toContain('maria@example.com');
  });

  it('titles every page with the page, workspace and product', async () => {
    const harness = await start('owner');
    expect(document.title).toBe('Dashboard · Canal Ways · Stayledger');
    await harness.navigateByUrl(`/app/${ORG_ID}/properties`);
    expect(document.title).toBe('Add property · Canal Ways · Stayledger');
    expect(composeTitle('Sign in', null)).toBe('Sign in · Stayledger');
  });

  it('leaves focus alone on first load, then moves it to the new page heading', async () => {
    const harness = await start('owner');
    await harness.fixture.whenStable();
    expect(document.activeElement?.textContent).not.toBe('Dashboard page');

    await harness.navigateByUrl(`/app/${ORG_ID}/calendar`);
    await harness.fixture.whenStable();
    const heading = document.activeElement as HTMLElement;
    expect(heading.tagName).toBe('H1');
    expect(heading.textContent).toBe('Calendar page');
    expect(heading.getAttribute('tabindex')).toBe('-1');

    // Query-only changes (filters, pagination) and in-page focus stay put.
    const link = (harness.routeNativeElement as HTMLElement).querySelector<HTMLElement>(
      '#in-page',
    )!;
    link.focus();
    await harness.navigateByUrl(`/app/${ORG_ID}/calendar?view=week`);
    await harness.fixture.whenStable();
    expect(document.activeElement).toBe(link);
  });

  it('offers demo data removal only to members who can update the workspace', async () => {
    const owner = await render('owner');
    expect(owner.textContent).toContain('You are exploring demo data.');
    expect(owner.textContent).toContain('Remove demo data');
  });

  it('shows the demo notice without the action to viewers', async () => {
    const viewer = await render('viewer');
    expect(viewer.textContent).toContain('You are exploring demo data.');
    expect(viewer.textContent).not.toContain('Remove demo data');
  });
});
