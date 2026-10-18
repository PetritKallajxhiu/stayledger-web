import { formatRelativeTime } from './relative-time';

describe('formatRelativeTime', () => {
  const now = new Date('2026-10-18T12:00:00.000Z');
  const at = (offsetMs: number) => new Date(now.getTime() + offsetMs).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;

  it('says "just now" for the last few seconds in either direction', () => {
    expect(formatRelativeTime(at(-10_000), now)).toBe('just now');
    expect(formatRelativeTime(at(20_000), now)).toBe('just now');
  });

  it('uses minutes, then hours', () => {
    expect(formatRelativeTime(at(-5 * MIN), now)).toBe('5 min ago');
    expect(formatRelativeTime(at(-50_000), now)).toBe('1 min ago');
    expect(formatRelativeTime(at(2 * HOUR), now)).toBe('in 2 hr');
    expect(formatRelativeTime(at(-3 * HOUR - 10 * MIN), now)).toBe('3 hr ago');
  });

  it('uses days and weeks for older instants', () => {
    expect(formatRelativeTime(at(-DAY), now)).toBe('yesterday');
    expect(formatRelativeTime(at(-3 * DAY), now)).toBe('3 days ago');
    expect(formatRelativeTime(at(-14 * DAY), now)).toBe('2 wk ago');
  });

  it('falls back to months and years', () => {
    expect(formatRelativeTime(at(-90 * DAY), now)).toBe('3 mo ago');
    expect(formatRelativeTime(at(-800 * DAY), now)).toBe('2 yr ago');
  });
});
