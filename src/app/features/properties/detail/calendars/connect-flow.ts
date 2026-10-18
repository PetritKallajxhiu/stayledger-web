import type { AbstractControl, ValidationErrors } from '@angular/forms';
import type { TestFeedResult } from '@stayledger/contracts';
import { formatDate } from '../../../../ui/format/dates';
import { formatNumber } from '../../../../ui/format/numbers';

/** Longest link the API accepts. */
export const FEED_URL_MAX_LENGTH = 2048;
/** Longest connection label the API accepts. */
export const CONNECTION_LABEL_MAX_LENGTH = 80;

/* -------------------------------------------------------------------------- */
/*  Link validation                                                           */
/* -------------------------------------------------------------------------- */

const ALLOWED_PROTOCOLS = new Set(['https:', 'webcal:', 'webcals:']);

/**
 * Why a pasted calendar link cannot be used, or `null` when it looks right.
 * Mirrors the API's first checks (https or webcal, no spaces, no credentials);
 * whether the platform answers is only known after testing it.
 */
export function feedUrlProblem(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.length > FEED_URL_MAX_LENGTH)
    return `The link is longer than ${formatNumber(FEED_URL_MAX_LENGTH)} characters.`;
  if (/\s/.test(url)) return 'The link contains spaces. Copy it again from the platform.';
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'This is not a link. Copy the calendar export link from the platform.';
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol))
    return 'Calendar links start with https:// or webcal://.';
  if (parsed.username || parsed.password)
    return 'Links containing a user name or password are not accepted.';
  if (!parsed.hostname)
    return 'This is not a link. Copy the calendar export link from the platform.';
  return null;
}

/** Reactive Forms validator for a calendar link; pair it with `Validators.required`. */
export function feedUrlValidator(control: AbstractControl<string>): ValidationErrors | null {
  const problem = feedUrlProblem(control.value ?? '');
  return problem ? { feedUrl: problem } : null;
}

/* -------------------------------------------------------------------------- */
/*  Steps                                                                     */
/* -------------------------------------------------------------------------- */

export const CONNECT_STEPS = ['platform', 'link', 'save'] as const;
export type ConnectStep = (typeof CONNECT_STEPS)[number];

export const CONNECT_STEP_LABELS: Readonly<Record<ConnectStep, string>> = {
  platform: 'Platform',
  link: 'Calendar link',
  save: 'Save',
};

/** Result of testing one link; `url` is the trimmed link that was tested. */
export type FeedTestState =
  | { status: 'idle' }
  | { status: 'testing'; url: string }
  | { status: 'done'; url: string; result: TestFeedResult }
  | { status: 'failed'; url: string; message: string };

/** The test outcome only counts for the link currently in the field. */
export function testForUrl(state: FeedTestState, url: string): FeedTestState {
  if (state.status === 'idle') return state;
  return state.url === url.trim() ? state : { status: 'idle' };
}

export interface ConnectFlowState {
  step: ConnectStep;
  hasChannel: boolean;
  urlValid: boolean;
  test: FeedTestState;
}

/**
 * Whether the primary action may move on: a platform must be chosen, and the
 * current link must be valid and tested. A link whose test found a problem
 * may still be saved (the platform may be briefly down); the save step warns.
 */
export function canAdvance(state: ConnectFlowState): boolean {
  switch (state.step) {
    case 'platform':
      return state.hasChannel;
    case 'link':
      return state.urlValid && state.test.status === 'done';
    case 'save':
      return state.hasChannel && state.urlValid;
  }
}

export function nextStep(step: ConnectStep): ConnectStep | null {
  return CONNECT_STEPS[CONNECT_STEPS.indexOf(step) + 1] ?? null;
}

export function previousStep(step: ConnectStep): ConnectStep | null {
  const index = CONNECT_STEPS.indexOf(step);
  return index > 0 ? (CONNECT_STEPS[index - 1] ?? null) : null;
}

/* -------------------------------------------------------------------------- */
/*  Test result text                                                          */
/* -------------------------------------------------------------------------- */

function count(value: number, one: string, many: string): string {
  return `${formatNumber(value)} ${value === 1 ? one : many}`;
}

/**
 * "We found 7 reservations and 2 blocked periods between 12 Nov 2026 and
 * 3 Oct 2027." For a working feed without entries, says that this is normal.
 */
export function testResultSummary(result: TestFeedResult): string {
  if (!result.reservations && !result.blocks) {
    return 'The link works, but the calendar has no upcoming stays or blocked dates yet. That is normal for a new or quiet listing.';
  }
  const found = `We found ${count(result.reservations, 'reservation', 'reservations')} and ${count(result.blocks, 'blocked period', 'blocked periods')}`;
  if (!result.range) return `${found}.`;
  const { from, to } = result.range;
  return from === to
    ? `${found} on ${formatDate(from)}.`
    : `${found} between ${formatDate(from)} and ${formatDate(to)}.`;
}
