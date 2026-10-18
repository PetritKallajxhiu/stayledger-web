import { TestBed } from '@angular/core/testing';
import { CHANNEL_CATALOG, SYNC_ERROR_HELP, type TestFeedResult } from '@stayledger/contracts';
import { provideAppIcons } from '../../../../ui/icons';
import type { FeedTestState } from './connect-flow';
import { FeedTestResult } from './feed-test-result';

const RESULT: TestFeedResult = {
  ok: true,
  eventCount: 9,
  reservations: 7,
  blocks: 2,
  range: { from: '2026-11-12', to: '2027-10-03' },
  error: null,
};

async function render(state: FeedTestState) {
  TestBed.configureTestingModule({ providers: [provideAppIcons()] });
  const fixture = TestBed.createComponent(FeedTestResult);
  fixture.componentRef.setInput('state', state);
  fixture.componentRef.setInput('channel', 'airbnb');
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('FeedTestResult', () => {
  it('renders nothing before a test', async () => {
    const element = await render({ status: 'idle' });
    expect(element.textContent?.trim()).toBe('');
  });

  it('says it is reading the calendar while the test runs', async () => {
    const element = await render({ status: 'testing', url: 'https://a.example/x.ics' });
    expect(element.textContent).toContain('Reading the calendar from Airbnb');
  });

  it('previews what a working link contains', async () => {
    const element = await render({
      status: 'done',
      url: 'https://a.example/x.ics',
      result: RESULT,
    });
    expect(element.textContent).toContain('The link works');
    expect(element.textContent).toContain(
      'We found 7 reservations and 2 blocked periods between 12 Nov 2026 and 3 Oct 2027.',
    );
    expect(element.querySelector('app-callout')?.className).toContain('bg-success-50');
  });

  it('explains a failed read, with the HTTP status and where to find the right link', async () => {
    const element = await render({
      status: 'done',
      url: 'https://a.example/x.ics',
      result: {
        ...RESULT,
        ok: false,
        eventCount: 0,
        reservations: 0,
        blocks: 0,
        range: null,
        error: {
          code: 'http_not_found',
          message: 'Not found',
          at: '2026-10-18T09:00:00Z',
          httpStatus: 404,
        },
      },
    });
    expect(element.textContent).toContain('We could not read this calendar (HTTP 404)');
    expect(element.textContent).toContain(SYNC_ERROR_HELP.http_not_found);
    expect(element.textContent).toContain(CHANNEL_CATALOG.airbnb.ical.exportLinkLocation);
    expect(element.querySelector('app-callout')?.className).toContain('bg-danger-50');
  });

  it('shows why the test itself could not run', async () => {
    const element = await render({
      status: 'failed',
      url: 'https://a.example/x.ics',
      message: 'Cannot reach the server. Check your connection and try again.',
    });
    expect(element.textContent).toContain('The link could not be tested');
    expect(element.textContent).toContain('Cannot reach the server.');
  });
});
