import { afterNextRender, type Injector } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import type { FieldError } from '@stayledger/contracts';

/** Message overrides per validator key, e.g. `{ pattern: 'Use the 13-character number.' }`. */
export type ValidationMessages = Readonly<Record<string, string>>;

/** Error key used for messages returned by the API for a specific field. */
export const SERVER_ERROR_KEY = 'server';

function numberParam(error: unknown, key: string): number | null {
  if (typeof error !== 'object' || error === null || !(key in error)) return null;
  const value = (error as Record<string, unknown>)[key];
  return typeof value === 'number' ? value : null;
}

function defaultMessage(key: string, error: unknown): string {
  switch (key) {
    case 'required':
      return 'This field is required.';
    case 'email':
      return 'Enter an email address like name@example.com.';
    case 'minlength':
      return `Use at least ${numberParam(error, 'requiredLength') ?? ''} characters.`;
    case 'maxlength':
      return `Use ${numberParam(error, 'requiredLength') ?? ''} characters or fewer.`;
    case 'min':
      return `Enter ${numberParam(error, 'min') ?? ''} or more.`;
    case 'max':
      return `Enter ${numberParam(error, 'max') ?? ''} or less.`;
    case 'pattern':
      return 'Check the format of this value.';
    default:
      return typeof error === 'string' ? error : 'Check this value.';
  }
}

/**
 * The single message to show for a control's errors: a server message wins,
 * then `required`, then the first remaining error. Overrides replace the
 * default text for a key.
 */
export function validationMessage(
  errors: ValidationErrors | null,
  overrides: ValidationMessages = {},
): string | null {
  if (!errors) return null;
  const keys = Object.keys(errors);
  if (!keys.length) return null;
  const key = [SERVER_ERROR_KEY, 'required'].find((k) => k in errors) ?? keys[0]!;
  return overrides[key] ?? defaultMessage(key, errors[key]);
}

/**
 * Puts API field errors (`ApiError.fieldErrors`) on the matching controls as
 * `{ server: message }`, marking them touched so they show immediately. The
 * error clears as soon as the user edits the field. Returns the messages that
 * did not match a control, to show in a Callout above the form.
 */
export function applyServerErrors(
  form: AbstractControl,
  fieldErrors: readonly FieldError[],
): string[] {
  const unmatched: string[] = [];
  for (const { field, message } of fieldErrors) {
    const control = form.get(field);
    if (!control) {
      unmatched.push(message);
      continue;
    }
    control.setErrors({ ...control.errors, [SERVER_ERROR_KEY]: message });
    control.markAsTouched();
  }
  return unmatched;
}

const INVALID_CONTROL = [
  '[aria-invalid="true"]',
  'input.ng-invalid:not(:disabled)',
  'select.ng-invalid:not(:disabled)',
  'textarea.ng-invalid:not(:disabled)',
].join(', ');

/** The first control in `container` that shows (or holds) an error, in document order. */
export function firstInvalidControl(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(INVALID_CONTROL);
}

/**
 * Moves focus to the first invalid control inside `container`. Call it after
 * a failed submit, passing the component's injector:
 *
 * ```ts
 * private readonly injector = inject(Injector);
 * save(form: HTMLFormElement) {
 *   if (this.form.invalid) {
 *     this.form.markAllAsTouched();
 *     focusFirstInvalid(form, this.injector);
 *     return;
 *   }
 * }
 * ```
 *
 * In a zoneless app `aria-invalid` is only written on the next render, so
 * with an injector the focus moves after that render. Without one it moves
 * immediately, matching Angular's `ng-invalid` class (already present on
 * controls that were invalid when last rendered).
 */
export function focusFirstInvalid(container: HTMLElement, injector?: Injector): void {
  const focus = () => firstInvalidControl(container)?.focus();
  if (injector) afterNextRender({ read: focus }, { injector });
  else focus();
}
