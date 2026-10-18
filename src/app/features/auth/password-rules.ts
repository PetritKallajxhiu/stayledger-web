import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@stayledger/contracts';

/**
 * Client-side mirror of the API's password rules (length, no single repeated
 * character, not built from the email address). The API also rejects very
 * common passwords; that list stays on the server and comes back as a field
 * error on submit.
 */

export type PasswordRuleKey = 'length' | 'notRepeated' | 'notEmail';

export interface PasswordRule {
  key: PasswordRuleKey;
  /** Shown in the live requirements list. */
  label: string;
  /** Shown as the field error when this rule fails. */
  message: string;
  met: boolean;
}

export interface PasswordContext {
  email?: string | null;
}

/** The API only checks email names of 4 characters or more. */
const MIN_EMAIL_NAME_LENGTH = 4;

function emailName(email: string | null | undefined): string | null {
  const name = email?.split('@')[0]?.trim().toLowerCase() ?? '';
  return name.length >= MIN_EMAIL_NAME_LENGTH ? name : null;
}

/** Every requirement with whether `password` meets it. An empty password meets none. */
export function passwordRules(password: string, context: PasswordContext = {}): PasswordRule[] {
  const filled = password.length > 0;
  const rules: PasswordRule[] = [
    {
      key: 'length',
      label: `At least ${PASSWORD_MIN_LENGTH} characters`,
      message:
        password.length > PASSWORD_MAX_LENGTH
          ? `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`
          : `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
      met: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    },
    {
      key: 'notRepeated',
      label: 'Not one character repeated',
      message: 'Avoid repeating a single character.',
      met: filled && !/^(.)\1+$/u.test(password),
    },
  ];
  const name = emailName(context.email);
  if (name) {
    rules.push({
      key: 'notEmail',
      label: 'Does not contain your email address',
      message: 'Avoid using your email address in your password.',
      met: filled && !password.toLowerCase().includes(name),
    });
  }
  return rules;
}

/** Error key set by {@link passwordValidator}; its value is the message to show. */
export const WEAK_PASSWORD_ERROR = 'weakPassword';
/** Error key set by {@link matchesControl}; its value is the message to show. */
export const MISMATCH_ERROR = 'mismatch';

/**
 * Fails with `{ weakPassword: message }` for the first unmet rule. Empty
 * values pass, so pair it with `Validators.required`. `context` is read on
 * every validation (e.g. the email typed in the same form).
 */
export function passwordValidator(context: () => PasswordContext = () => ({})): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value === '') return null;
    const failed = passwordRules(value, context()).find((rule) => !rule.met);
    return failed ? { [WEAK_PASSWORD_ERROR]: failed.message } : null;
  };
}

/**
 * Confirmation fields: fails with `{ mismatch: message }` unless the value
 * equals the sibling control `otherName`. Re-validate this control when the
 * other one changes.
 */
export function matchesControl(
  otherName: string,
  message = 'The passwords do not match.',
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const other: unknown = control.parent?.get(otherName)?.value;
    if (!control.value || control.value === other) return null;
    return { [MISMATCH_ERROR]: message };
  };
}
