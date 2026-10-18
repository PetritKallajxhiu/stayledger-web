import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { ComplianceStatus } from '@stayledger/contracts';
import { provideAppIcons } from '../../../../ui/icons';
import { ComplianceStatusPanel } from './compliance-status-panel';

const STATUS: ComplianceStatus = {
  propertyId: 'p1',
  propertyName: 'Shoreditch Loft',
  year: 2026,
  settings: {
    propertyId: 'p1',
    jurisdiction: 'GB-LND',
    capOverride: null,
    registrationNumber: null,
    priorNights: 10,
    priorNightsYear: 2026,
    enforceInExportFeeds: true,
    bufferNights: 0,
  },
  cap: 90,
  bookedNights: 61,
  stayedNights: 48,
  priorNights: 10,
  totalNights: 71,
  remainingNights: 19,
  usedRatio: 71 / 90,
  level: 'approaching',
  limitReachedOn: '2026-12-02',
  enforcementActive: false,
  registration: { required: false, provided: false, valid: null },
  byChannel: [
    { channel: 'airbnb', nights: 40 },
    { channel: 'booking_com', nights: 21 },
    { channel: 'vrbo', nights: 0 },
  ],
};

async function render(status: ComplianceStatus) {
  TestBed.configureTestingModule({ providers: [provideAppIcons(), provideRouter([])] });
  const fixture = TestBed.createComponent(ComplianceStatusPanel);
  fixture.componentRef.setInput('status', status);
  fixture.componentRef.setInput('reservationsLink', ['/app', 'org1', 'reservations']);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('ComplianceStatusPanel', () => {
  it('shows nights against the cap as an accessible meter with the level', async () => {
    const element = await render(STATUS);
    const meter = element.querySelector('[role="meter"]')!;
    expect(meter.getAttribute('aria-valuenow')).toBe('71');
    expect(meter.getAttribute('aria-valuemax')).toBe('90');
    expect(meter.getAttribute('aria-valuetext')).toBe('71 of 90 nights');
    expect(element.textContent).toContain('Approaching limit');
    expect(element.textContent).toContain('19 nights left this year.');
    expect(element.textContent).toContain('Current bookings reach the cap on 2 Dec 2026.');
  });

  it('breaks the count down and lists platforms with nights, largest first', async () => {
    const element = await render(STATUS);
    const rows = Array.from(element.querySelectorAll('dl div')).map((row) => [
      row.querySelector('dt')?.textContent?.trim(),
      row.querySelector('dd')?.textContent?.trim(),
    ]);
    expect(rows).toEqual([
      ['Booked on your calendars', '61'],
      ['of which already stayed', '48'],
      ['Let before tracking started', '10'],
      ['Total', '71'],
    ]);
    const platforms = Array.from(element.querySelectorAll('ul li')).map((li) => [
      li.querySelector('app-channel-badge')?.textContent?.trim(),
      li.querySelector('.tabular-nums')?.textContent?.trim(),
    ]);
    expect(platforms).toEqual([
      ['Airbnb', '40'],
      ['Booking.com', '21'],
    ]);
  });

  it('explains that date-only platforms count closures until they are marked', async () => {
    const element = await render(STATUS);
    expect(element.textContent).toContain(
      'Booking.com only share unavailable dates, so a closure there counts as let nights',
    );
  });

  it('flags nights over the cap and active enforcement', async () => {
    const element = await render({
      ...STATUS,
      totalNights: 95,
      remainingNights: -5,
      level: 'over_limit',
      enforcementActive: true,
      registration: { required: true, provided: false, valid: null },
    });
    expect(element.textContent).toContain('5 nights over the cap.');
    expect(element.textContent).toContain('Hub links are blocking the rest of the year');
    expect(element.textContent).toContain('Over limit');
    expect(element.textContent).toContain('Missing');
  });

  it('invites choosing a rule when the property is not tracked', async () => {
    const element = await render({
      ...STATUS,
      settings: { ...STATUS.settings, jurisdiction: null },
      cap: null,
      remainingNights: null,
      level: 'not_tracked',
      limitReachedOn: null,
    });
    expect(element.querySelector('[role="meter"]')).toBeNull();
    expect(element.textContent).toContain('Choose the local rule');
    expect(element.textContent).toContain('Not tracked');
  });
});
