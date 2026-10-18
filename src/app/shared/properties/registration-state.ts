import type { ComplianceStatus } from '@stayledger/contracts';
import type { Tone } from '../../ui/badge';

export interface RegistrationState {
  label: string;
  tone: Tone;
}

/** Plain-language registration state of a property's compliance status. */
export function registrationState(
  registration: ComplianceStatus['registration'],
): RegistrationState {
  if (!registration.provided)
    return registration.required
      ? { label: 'Missing', tone: 'danger' }
      : { label: 'Not required', tone: 'neutral' };
  if (registration.valid === false) return { label: 'Check the format', tone: 'warning' };
  return { label: 'Provided', tone: 'success' };
}
