import { formatDate, formatDateRange, formatDateTime } from './dates';

describe('date formatting', () => {
  it('formats a calendar date without shifting it', () => {
    expect(formatDate('2026-07-12')).toBe('12 Jul 2026');
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026');
    expect(formatDate('2026-12-31')).toBe('31 Dec 2026');
  });

  it('collapses month and year inside one month', () => {
    expect(formatDateRange('2026-07-12', '2026-07-15')).toBe('12–15 Jul 2026');
  });

  it('keeps both months when a range crosses a month', () => {
    expect(formatDateRange('2026-07-28', '2026-08-02')).toBe('28 Jul – 2 Aug 2026');
  });

  it('keeps both years when a range crosses a year', () => {
    expect(formatDateRange('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 – 2 Jan 2027');
  });

  it('shows a single date when start and end are equal', () => {
    expect(formatDateRange('2026-07-12', '2026-07-12')).toBe('12 Jul 2026');
  });

  it('formats an instant in the requested time zone', () => {
    expect(formatDateTime('2026-07-12T13:05:00.000Z', 'Europe/London')).toBe('12 Jul 2026, 14:05');
    expect(formatDateTime('2026-07-12T23:30:00.000Z', 'Europe/Paris')).toBe('13 Jul 2026, 01:30');
  });
});
