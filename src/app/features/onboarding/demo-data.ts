import { ORGANIZATION_NAME_MAX_LENGTH } from '@stayledger/contracts';

/** One sentence on what the demo contains and that it can be removed (matches the API's demo scenario). */
export const DEMO_DATA_SUMMARY =
  'We add four sample homes in Amsterdam, London, Paris and Lisbon with their Airbnb, Booking.com, Vrbo and Holidu calendars, upcoming stays, a double booking and a night cap close to its limit, and you can remove them any time in Settings.';

/** "Maria's demo" from "Maria Lopez"; a neutral name when the user has none. */
export function demoWorkspaceName(userName: string | null | undefined): string {
  const first = userName?.trim().split(/\s+/)[0];
  if (!first) return 'Demo workspace';
  const suffix = "'s demo";
  return `${first.slice(0, ORGANIZATION_NAME_MAX_LENGTH - suffix.length)}${suffix}`;
}
