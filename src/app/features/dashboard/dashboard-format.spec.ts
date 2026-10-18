import {
  essentialsProgress,
  greetingFor,
  greetingLine,
  hourIn,
  longDateIn,
  relativeDayLabel,
} from './dashboard-format';

describe('dashboard greeting', () => {
  it('greets by the hour of day', () => {
    expect(greetingFor(4)).toBe('Good evening');
    expect(greetingFor(5)).toBe('Good morning');
    expect(greetingFor(12)).toBe('Good afternoon');
    expect(greetingFor(18)).toBe('Good evening');
  });

  it('uses the first name only', () => {
    expect(greetingLine(9, 'Maria Lopez Garcia')).toBe('Good morning, Maria');
    expect(greetingLine(9, null)).toBe('Good morning');
  });

  it('reads the hour and date in the workspace time zone', () => {
    const now = new Date('2026-10-18T22:30:00.000Z');
    expect(hourIn('Europe/Amsterdam', now)).toBe(0);
    expect(hourIn('America/New_York', now)).toBe(18);
    expect(longDateIn('Europe/Amsterdam', now)).toBe('Monday 19 October');
    expect(longDateIn('America/New_York', now)).toBe('Sunday 18 October');
  });
});

describe('relativeDayLabel', () => {
  it('names nearby days and formats the rest', () => {
    expect(relativeDayLabel('2026-10-18', '2026-10-18')).toBe('Today');
    expect(relativeDayLabel('2026-10-19', '2026-10-18')).toBe('Tomorrow');
    expect(relativeDayLabel('2026-10-17', '2026-10-18')).toBe('Yesterday');
    expect(relativeDayLabel('2026-10-21', '2026-10-18')).toBe('Wed 21 Oct');
  });
});

describe('essentialsProgress', () => {
  it('counts the first three setup steps only', () => {
    expect(
      essentialsProgress({
        essentialsComplete: false,
        steps: [
          { key: 'property', done: true },
          { key: 'channel', done: true },
          { key: 'export', done: false },
          { key: 'compliance', done: true },
          { key: 'team', done: true },
        ],
      }),
    ).toEqual({ done: 2, total: 3 });
  });
});
