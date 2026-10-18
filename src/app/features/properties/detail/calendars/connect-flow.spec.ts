import { FormControl } from '@angular/forms';
import type { TestFeedResult } from '@stayledger/contracts';
import {
  canAdvance,
  type ConnectFlowState,
  feedUrlProblem,
  feedUrlValidator,
  type FeedTestState,
  nextStep,
  previousStep,
  testForUrl,
  testResultSummary,
} from './connect-flow';

const OK: TestFeedResult = {
  ok: true,
  eventCount: 9,
  reservations: 7,
  blocks: 2,
  range: { from: '2026-11-12', to: '2027-10-03' },
  error: null,
};

describe('calendar link validation', () => {
  it('accepts https and webcal links, ignoring surrounding spaces', () => {
    expect(feedUrlProblem('https://www.airbnb.com/calendar/ical/123.ics?s=abc')).toBeNull();
    expect(feedUrlProblem('  https://admin.booking.com/hotel/ical.html?t=1  ')).toBeNull();
    expect(feedUrlProblem('webcal://example.com/feed.ics')).toBeNull();
    expect(feedUrlProblem('WEBCALS://example.com/feed.ics')).toBeNull();
  });

  it('leaves empty input to the required validator', () => {
    expect(feedUrlProblem('')).toBeNull();
    expect(feedUrlProblem('   ')).toBeNull();
  });

  it('explains what is wrong with links we cannot use', () => {
    expect(feedUrlProblem('http://example.com/feed.ics')).toBe(
      'Calendar links start with https:// or webcal://.',
    );
    expect(feedUrlProblem('www.airbnb.com/calendar/ical/1.ics')).toMatch(/not a link/);
    expect(feedUrlProblem('https://example.com/my feed.ics')).toMatch(/contains spaces/);
    expect(feedUrlProblem('https://user:secret@example.com/feed.ics')).toMatch(
      /user name or password/,
    );
    expect(feedUrlProblem(`https://example.com/${'a'.repeat(2050)}`)).toMatch(/longer than/);
  });

  it('reports problems through a Reactive Forms validator', () => {
    const control = new FormControl('ftp://example.com/feed.ics', {
      nonNullable: true,
      validators: feedUrlValidator,
    });
    expect(control.errors).toEqual({ feedUrl: 'Calendar links start with https:// or webcal://.' });
    control.setValue(' https://example.com/feed.ics ');
    expect(control.errors).toBeNull();
  });
});

describe('connect flow steps', () => {
  const state = (overrides: Partial<ConnectFlowState>): ConnectFlowState => ({
    step: 'platform',
    hasChannel: false,
    urlValid: false,
    test: { status: 'idle' },
    ...overrides,
  });
  const done: FeedTestState = { status: 'done', url: 'https://a.example/x.ics', result: OK };

  it('moves through platform, link and save in order', () => {
    expect(nextStep('platform')).toBe('link');
    expect(nextStep('link')).toBe('save');
    expect(nextStep('save')).toBeNull();
    expect(previousStep('save')).toBe('link');
    expect(previousStep('link')).toBe('platform');
    expect(previousStep('platform')).toBeNull();
  });

  it('needs a platform before the link step', () => {
    expect(canAdvance(state({ step: 'platform' }))).toBe(false);
    expect(canAdvance(state({ step: 'platform', hasChannel: true }))).toBe(true);
  });

  it('needs a valid, tested link before saving', () => {
    const link = { step: 'link' as const, hasChannel: true };
    expect(canAdvance(state({ ...link, urlValid: false, test: done }))).toBe(false);
    expect(canAdvance(state({ ...link, urlValid: true }))).toBe(false);
    expect(
      canAdvance(state({ ...link, urlValid: true, test: { status: 'testing', url: 'x' } })),
    ).toBe(false);
    expect(canAdvance(state({ ...link, urlValid: true, test: done }))).toBe(true);
  });

  it('lets a link whose test found a problem continue, so a platform outage does not block saving', () => {
    const failed: FeedTestState = {
      status: 'done',
      url: 'https://a.example/x.ics',
      result: { ...OK, ok: false, error: { code: 'timeout', message: 'Timed out', at: '' } },
    };
    expect(
      canAdvance(state({ step: 'link', hasChannel: true, urlValid: true, test: failed })),
    ).toBe(true);
  });

  it('forgets a test result once the link in the field changes', () => {
    expect(testForUrl(done, '  https://a.example/x.ics ')).toBe(done);
    expect(testForUrl(done, 'https://a.example/other.ics')).toEqual({ status: 'idle' });
    expect(testForUrl({ status: 'idle' }, 'https://a.example/x.ics')).toEqual({ status: 'idle' });
  });
});

describe('testResultSummary', () => {
  it('previews what the calendar contains and the dates it covers', () => {
    expect(testResultSummary(OK)).toBe(
      'We found 7 reservations and 2 blocked periods between 12 Nov 2026 and 3 Oct 2027.',
    );
  });

  it('uses singular words and a single date when it fits', () => {
    expect(
      testResultSummary({
        ...OK,
        reservations: 1,
        blocks: 1,
        range: { from: '2026-12-01', to: '2026-12-01' },
      }),
    ).toBe('We found 1 reservation and 1 blocked period on 1 Dec 2026.');
  });

  it('says an empty calendar is normal rather than a failure', () => {
    expect(
      testResultSummary({ ...OK, eventCount: 0, reservations: 0, blocks: 0, range: null }),
    ).toMatch(/^The link works, but the calendar has no upcoming stays or blocked dates yet/);
  });
});
