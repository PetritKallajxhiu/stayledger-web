import { FormControl, FormGroup, Validators } from '@angular/forms';
import { applyServerErrors, focusFirstInvalid, validationMessage } from './validation';

describe('validationMessage', () => {
  it('returns null without errors', () => {
    expect(validationMessage(null)).toBeNull();
    expect(validationMessage({})).toBeNull();
  });

  it('maps the built-in validator keys', () => {
    expect(validationMessage({ required: true })).toBe('This field is required.');
    expect(validationMessage({ email: true })).toBe(
      'Enter an email address like name@example.com.',
    );
    expect(validationMessage({ minlength: { requiredLength: 12, actualLength: 3 } })).toBe(
      'Use at least 12 characters.',
    );
    expect(validationMessage({ maxlength: { requiredLength: 80, actualLength: 81 } })).toBe(
      'Use 80 characters or fewer.',
    );
    expect(validationMessage({ min: { min: 0, actual: -1 } })).toBe('Enter 0 or more.');
    expect(validationMessage({ max: { max: 365, actual: 400 } })).toBe('Enter 365 or less.');
    expect(validationMessage({ pattern: { requiredPattern: '^x$', actualValue: 'y' } })).toBe(
      'Check the format of this value.',
    );
  });

  it('prefers server messages, then required', () => {
    expect(validationMessage({ email: true, required: true })).toBe('This field is required.');
    expect(validationMessage({ required: true, server: 'This email is already registered.' })).toBe(
      'This email is already registered.',
    );
  });

  it('applies overrides and falls back for unknown keys', () => {
    expect(validationMessage({ pattern: {} }, { pattern: 'Use the 13-character number.' })).toBe(
      'Use the 13-character number.',
    );
    expect(validationMessage({ dateOrder: 'Check-out must be after check-in.' })).toBe(
      'Check-out must be after check-in.',
    );
    expect(validationMessage({ custom: true })).toBe('Check this value.');
  });
});

describe('applyServerErrors', () => {
  it('sets server errors on matching controls and returns the rest', () => {
    const form = new FormGroup({
      name: new FormControl('Canal 2B', { nonNullable: true, validators: [Validators.required] }),
      address: new FormGroup({ city: new FormControl('', { nonNullable: true }) }),
    });
    const unmatched = applyServerErrors(form, [
      { field: 'address.city', message: 'Unknown city.' },
      { field: 'plan', message: 'Your plan allows 1 property.' },
    ]);
    const city = form.get('address.city')!;
    expect(city.errors).toEqual({ server: 'Unknown city.' });
    expect(city.touched).toBe(true);
    expect(unmatched).toEqual(['Your plan allows 1 property.']);

    city.setValue('Amsterdam');
    expect(city.errors).toBeNull();
  });
});

describe('focusFirstInvalid', () => {
  // The real-form flow (submit → markAllAsTouched → focus after render) is covered in field.spec.ts.
  it('focuses the first control marked invalid', () => {
    const container = document.createElement('form');
    container.innerHTML =
      '<input id="a" /><input id="b" aria-invalid="true" /><input id="c" aria-invalid="true" />';
    document.body.append(container);
    focusFirstInvalid(container);
    expect(document.activeElement?.id).toBe('b');
    container.remove();
  });

  it("falls back to Angular's ng-invalid class before aria-invalid is rendered", () => {
    const container = document.createElement('form');
    container.innerHTML =
      '<input id="a" class="ng-valid" /><input id="b" class="ng-invalid" disabled /><select id="c" class="ng-invalid"></select>';
    document.body.append(container);
    focusFirstInvalid(container);
    expect(document.activeElement?.id).toBe('c');
    container.remove();
  });
});
