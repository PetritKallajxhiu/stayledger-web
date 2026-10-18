import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TestBed } from '@angular/core/testing';
import type { ChannelConnection, TestFeedResult } from '@stayledger/contracts';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { provideAppIcons } from '../../../../ui/icons';
import { ConnectCalendarDialog, type ConnectCalendarData } from './connect-calendar-dialog';

const URL = 'https://www.airbnb.com/calendar/ical/123.ics?s=secret';

const RESULT: TestFeedResult = {
  ok: true,
  eventCount: 3,
  reservations: 2,
  blocks: 1,
  range: { from: '2026-11-01', to: '2026-12-20' },
  error: null,
};

const CONNECTION = { id: 'c1', channel: 'airbnb', health: 'pending' } as ChannelConnection;

async function setup() {
  const api = {
    test: vi.fn(() => Promise.resolve(RESULT)),
    create: vi.fn(() => Promise.resolve(CONNECTION)),
  };
  const ref = { close: vi.fn(), disableClose: false };
  const data: ConnectCalendarData = {
    orgId: 'org1',
    property: { id: 'p1', name: 'Canal 2B' },
    connectedChannels: ['booking_com'],
  };
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      { provide: ConnectionsApi, useValue: api },
      { provide: DialogRef, useValue: ref },
      { provide: DIALOG_DATA, useValue: data },
    ],
  });
  const fixture = TestBed.createComponent(ConnectCalendarDialog);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const submit = async () => {
    element.querySelector<HTMLFormElement>('form')!.requestSubmit();
    await fixture.whenStable();
  };
  return { fixture, element, api, ref, submit };
}

/** The radio card of a platform, by its visible name. */
function choosePlatform(element: HTMLElement, name: string): void {
  const card = Array.from(element.querySelectorAll('label.ui-radio-card')).find(
    (label) => label.querySelector('.font-medium')?.textContent?.trim() === name,
  );
  card!.querySelector('input')!.click();
}

function primaryButton(element: HTMLElement): HTMLButtonElement {
  return element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
}

describe('ConnectCalendarDialog', () => {
  it('marks platforms that are already connected', async () => {
    const { element } = await setup();
    const booking = Array.from(element.querySelectorAll('label.ui-radio-card')).find((label) =>
      label.textContent?.includes('Booking.com'),
    );
    expect(booking?.textContent).toContain('Already connected to this property');
    expect(element.querySelector('[aria-current="step"]')?.textContent).toContain('Platform');
  });

  it('walks from platform to a tested link to saving, then forgets the link', async () => {
    const { element, api, ref, fixture, submit } = await setup();

    await submit();
    expect(element.textContent).toContain('Choose the platform the calendar link comes from.');

    choosePlatform(element, 'Airbnb');
    await submit();
    expect(element.querySelector('h3')?.textContent).toContain(
      'Copy the calendar link from Airbnb',
    );
    expect(primaryButton(element).textContent).toContain('Test link');

    const input = element.querySelector<HTMLInputElement>('input[type="url"]')!;
    input.value = `  ${URL}  `;
    input.dispatchEvent(new Event('input'));
    await submit();
    expect(api.test).toHaveBeenCalledWith('org1', { url: URL, channel: 'airbnb' });
    await fixture.whenStable();
    expect(element.textContent).toContain('We found 2 reservations and 1 blocked period');
    expect(primaryButton(element).textContent).toContain('Continue');

    await submit();
    expect(element.querySelector('h3')?.textContent).toContain('Save the Airbnb calendar');
    await submit();
    expect(api.create).toHaveBeenCalledWith('org1', {
      propertyId: 'p1',
      channel: 'airbnb',
      url: URL,
    });
    expect(ref.close).toHaveBeenCalledWith(CONNECTION);
    expect(element.querySelector('input[type="url"]')).toBeNull();
  });

  it('asks for a valid link before testing it', async () => {
    const { element, api, submit } = await setup();
    choosePlatform(element, 'Vrbo');
    await submit();
    const input = element.querySelector<HTMLInputElement>('input[type="url"]')!;
    input.value = 'http://example.com/feed.ics';
    input.dispatchEvent(new Event('input'));
    await submit();
    expect(api.test).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Calendar links start with https:// or webcal://.');
  });
});
