import { FormControl, FormGroup } from '@angular/forms';
import {
  matchesControl,
  MISMATCH_ERROR,
  type PasswordRuleKey,
  passwordRules,
  passwordValidator,
  WEAK_PASSWORD_ERROR,
} from './password-rules';

function met(password: string, email?: string): Partial<Record<PasswordRuleKey, boolean>> {
  return Object.fromEntries(passwordRules(password, { email }).map((r) => [r.key, r.met]));
}

describe('password rules', () => {
  it('meets nothing while the password is empty', () => {
    expect(met('', 'maria@example.com')).toEqual({
      length: false,
      notRepeated: false,
      notEmail: false,
    });
  });

  it('requires between 12 and 128 characters', () => {
    expect(met('short-pass1').length).toBe(false);
    expect(met('long-enough-1').length).toBe(true);
    expect(met('x'.repeat(64) + 'y'.repeat(65)).length).toBe(false);
  });

  it('rejects one character repeated, like the API', () => {
    expect(met('aaaaaaaaaaaa').notRepeated).toBe(false);
    expect(met('aaaaaaaaaaab').notRepeated).toBe(true);
  });

  it('checks the email name only when it is long enough to matter', () => {
    expect(met('my-maria-calendar', 'maria@example.com').notEmail).toBe(false);
    expect(met('my-MARIA-calendar', 'Maria@example.com').notEmail).toBe(false);
    expect(met('canal-house-2026', 'maria@example.com').notEmail).toBe(true);
    // Short local parts (< 4 characters) are not checked, so the rule is not listed.
    expect(passwordRules('anything-goes-1', { email: 'al@example.com' }).map((r) => r.key)).toEqual(
      ['length', 'notRepeated'],
    );
  });

  it('validates with the first unmet rule as the message, and leaves empty values to required', () => {
    const validate = passwordValidator(() => ({ email: 'maria@example.com' }));
    expect(validate(new FormControl(''))).toBeNull();
    expect(validate(new FormControl('short'))).toEqual({
      [WEAK_PASSWORD_ERROR]: 'Use at least 12 characters.',
    });
    expect(validate(new FormControl('maria-holiday-homes'))).toEqual({
      [WEAK_PASSWORD_ERROR]: 'Avoid using your email address in your password.',
    });
    expect(validate(new FormControl('canal-house-2026'))).toBeNull();
  });

  it('matches a confirmation field against its sibling', () => {
    const form = new FormGroup({
      password: new FormControl('canal-house-2026'),
      confirm: new FormControl('', matchesControl('password')),
    });
    const confirm = form.controls.confirm;
    expect(confirm.errors).toBeNull();
    confirm.setValue('canal-house-2025');
    expect(confirm.errors).toEqual({ [MISMATCH_ERROR]: 'The passwords do not match.' });
    confirm.setValue('canal-house-2026');
    expect(confirm.errors).toBeNull();
  });
});
