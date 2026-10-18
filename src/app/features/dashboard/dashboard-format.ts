import {
  diffDays,
  type IsoDate,
  ONBOARDING_STEPS,
  type OnboardingStatus,
} from '@stayledger/contracts';
import { UI_LOCALE } from '../../ui/format/locale';

/** Hour of day (0–23) at `now` in an IANA time zone. */
export function hourIn(timeZone: string, now: Date): number {
  const hour = new Intl.DateTimeFormat(UI_LOCALE, {
    hour: 'numeric',
    hourCycle: 'h23',
    timeZone,
  }).format(now);
  return Number(hour) % 24;
}

/** "Good morning", "Good afternoon" or "Good evening" for an hour of the day. */
export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** "Good morning, Maria" (first name only), or just the greeting without a name. */
export function greetingLine(hour: number, fullName: string | null | undefined): string {
  const firstName = fullName?.trim().split(/\s+/)[0];
  return firstName ? `${greetingFor(hour)}, ${firstName}` : greetingFor(hour);
}

/** "Sunday 18 October" for `now` in an IANA time zone. */
export function longDateIn(timeZone: string, now: Date): string {
  return new Intl.DateTimeFormat(UI_LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  })
    .format(now)
    .replace(',', '');
}

const shortDay = new Intl.DateTimeFormat(UI_LOCALE, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** "Today", "Tomorrow", "Yesterday", else "Wed 21 Oct", relative to the workspace's today. */
export function relativeDayLabel(date: IsoDate, today: IsoDate): string {
  const offset = diffDays(today, date);
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  if (offset === -1) return 'Yesterday';
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return shortDay.format(new Date(Date.UTC(year, month - 1, day))).replace(',', '');
}

/** The essential setup steps (the first three) and how many are done. */
export function essentialsProgress(status: OnboardingStatus): { done: number; total: number } {
  const essentials = ONBOARDING_STEPS.slice(0, 3);
  const done = status.steps.filter((step) => essentials.includes(step.key) && step.done).length;
  return { done, total: essentials.length };
}
