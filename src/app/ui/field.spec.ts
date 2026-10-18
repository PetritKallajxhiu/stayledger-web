import { Component, inject, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Field } from './field';
import { TextInput } from './form-controls';
import { focusFirstInvalid } from './validation';

@Component({
  imports: [ReactiveFormsModule, Field, TextInput],
  template: `
    <form [formGroup]="form">
      <app-field label="Email" hint="We send alerts here.">
        <input appInput type="email" formControlName="email" />
      </app-field>
    </form>
  `,
})
class Host {
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
}

@Component({
  imports: [ReactiveFormsModule, Field, TextInput],
  template: `
    <form #formEl [formGroup]="form" (ngSubmit)="save(formEl)">
      <app-field label="Property name">
        <input appInput formControlName="name" />
      </app-field>
      <app-field label="Notes">
        <input appInput formControlName="notes" />
      </app-field>
      <app-field label="Registration number">
        <input appInput formControlName="registration" />
      </app-field>
      <button type="submit">Save property</button>
    </form>
  `,
})
class SubmitHost {
  private readonly injector = inject(Injector);
  readonly form = new FormGroup({
    name: new FormControl('Canal 2B', { nonNullable: true, validators: [Validators.required] }),
    notes: new FormControl('', { nonNullable: true }),
    registration: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  save(formEl: HTMLFormElement): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formEl, this.injector);
    }
  }
}

describe('Field', () => {
  it('wires label, hint, required and error state to the control', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector('input')!;
    const label = element.querySelector('label')!;
    const hint = element.querySelector('p')!;

    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-describedby')).toBe(hint.id);
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    fixture.componentInstance.form.controls.email.markAsTouched();
    await fixture.whenStable();

    expect(input.getAttribute('aria-invalid')).toBe('true');
    const error = element.querySelector('app-field-errors')!;
    expect(error.textContent?.trim()).toBe('This field is required.');
    expect(input.getAttribute('aria-describedby')).toBe(`${hint.id} ${error.id}`);

    input.value = 'host@example.com';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(element.querySelector('app-field-errors')).toBeNull();
  });

  it('derives the required marker from Validators.required', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector('input')!;
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(element.querySelector('label span[aria-hidden="true"]')?.textContent).toBe('*');

    const email = fixture.componentInstance.form.controls.email;
    email.removeValidators(Validators.required);
    email.updateValueAndValidity();
    await fixture.whenStable();
    expect(input.hasAttribute('aria-required')).toBe(false);
    expect(element.querySelector('label span[aria-hidden="true"]')).toBeNull();
  });

  it('shows errors after a submit and focuses the first invalid control', async () => {
    const fixture = TestBed.createComponent(SubmitHost);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const [name, notes, registration] = Array.from(element.querySelectorAll('input'));
    expect(registration!.hasAttribute('aria-invalid')).toBe(false);

    element.querySelector('button')!.click();
    await fixture.whenStable();

    expect(name!.hasAttribute('aria-invalid')).toBe(false);
    expect(notes!.hasAttribute('aria-invalid')).toBe(false);
    expect(registration!.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(registration);
    expect(element.textContent).toContain('This field is required.');
  });
});
