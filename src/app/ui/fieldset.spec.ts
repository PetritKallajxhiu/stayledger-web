import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { Fieldset } from './fieldset';

function dateOrder(group: AbstractControl): ValidationErrors | null {
  const { checkIn, checkOut } = group.value as { checkIn: string; checkOut: string };
  return checkIn && checkOut && checkOut <= checkIn ? { dateOrder: true } : null;
}

@Component({
  imports: [ReactiveFormsModule, Fieldset],
  template: `
    <form [formGroup]="form">
      <app-fieldset
        legend="Dates of stay"
        hint="Check-out is the departure day."
        [control]="form.controls.dates"
        [messages]="{ dateOrder: 'Check-out must be after check-in.' }"
      >
        <div formGroupName="dates">
          <input type="date" formControlName="checkIn" aria-label="Check-in" />
          <input type="date" formControlName="checkOut" aria-label="Check-out" />
        </div>
      </app-fieldset>
      <app-fieldset legend="View" [control]="form.controls.view">
        <label><input type="radio" formControlName="view" value="month" /> Month</label>
        <label><input type="radio" formControlName="view" value="week" /> Week</label>
      </app-fieldset>
    </form>
  `,
})
class Host {
  readonly form = new FormGroup({
    dates: new FormGroup(
      {
        checkIn: new FormControl('2026-07-12', { nonNullable: true }),
        checkOut: new FormControl('2026-07-10', { nonNullable: true }),
      },
      { validators: dateOrder },
    ),
    view: new FormControl<string | null>(null, { validators: [Validators.required] }),
  });
}

describe('Fieldset', () => {
  it('names the group with a legend and describes it with the hint', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [dates] = Array.from<HTMLFieldSetElement>(
      fixture.nativeElement.querySelectorAll('fieldset'),
    );
    expect(dates!.querySelector('legend')?.textContent?.trim()).toBe('Dates of stay');
    const hintId = dates!.getAttribute('aria-describedby')!;
    expect(document.getElementById(hintId)?.textContent).toBe('Check-out is the departure day.');
  });

  it('shows group-level errors once touched and links them to the group', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('app-field-errors')).toBeNull();

    fixture.componentInstance.form.controls.dates.markAsTouched();
    await fixture.whenStable();
    const dates = element.querySelector('fieldset')!;
    const error = dates.querySelector('app-field-errors')!;
    expect(error.textContent?.trim()).toBe('Check-out must be after check-in.');
    expect(dates.getAttribute('aria-describedby')?.split(' ')).toContain(error.id);
  });

  it('derives the required marker from the control validators', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const view = fixture.nativeElement.querySelectorAll('fieldset')[1] as HTMLFieldSetElement;
    expect(view.querySelector('legend')?.textContent).toContain('(required)');
    const dates = fixture.nativeElement.querySelector('fieldset') as HTMLFieldSetElement;
    expect(dates.querySelector('legend')?.textContent).not.toContain('(required)');
  });
});
