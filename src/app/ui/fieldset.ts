import {
  booleanAttribute,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { type AbstractControl, FormGroupDirective, type ValidationErrors } from '@angular/forms';
import { merge } from 'rxjs';
import { hasRequiredValidator } from './field-control';
import { FieldErrors } from './field-errors';
import { uniqueId } from './id';
import type { ValidationMessages } from './validation';

interface GroupState {
  errors: ValidationErrors | null;
  show: boolean;
  required: boolean;
}

const EMPTY: GroupState = { errors: null, show: false, required: false };

/**
 * A group of related controls with one name: radio groups, radio cards,
 * a check-in/check-out pair. Renders a native <fieldset> and <legend>, an
 * optional hint, and the group's own errors (for example `dateOrder` on a
 * FormGroup, or `required` on the FormControl behind a radio group) once
 * the group is touched or the form is submitted.
 *
 * ```html
 * <app-fieldset legend="Night-cap rule" hint="Pick the local rule or set your own." [control]="form.controls.rule">
 *   <label class="ui-radio-card"><input type="radio" formControlName="rule" value="GB-LND" /> …</label>
 *   <label class="ui-radio-card"><input type="radio" formControlName="rule" value="custom" /> …</label>
 * </app-fieldset>
 * ```
 */
@Component({
  selector: 'app-fieldset',
  imports: [FieldErrors],
  host: { class: 'block' },
  template: `
    <fieldset class="m-0 min-w-0 border-0 p-0" [attr.aria-describedby]="describedBy()">
      <legend class="mb-1.5 p-0 text-sm font-medium text-ink" [class.sr-only]="hideLegend()">
        {{ legend() }}
        @if (isRequired()) {
          <span class="text-danger-700" aria-hidden="true">*</span>
          <span class="sr-only">(required)</span>
        }
      </legend>
      @if (hint(); as text) {
        <p class="mb-2.5 text-caption text-ink-subtle" [id]="hintId">{{ text }}</p>
      }
      <div [class]="contentClass()"><ng-content /></div>
      @if (state().show) {
        <app-field-errors
          class="mt-1.5"
          [id]="errorId"
          [errors]="state().errors"
          [messages]="messages()"
        />
      }
    </fieldset>
  `,
})
export class Fieldset {
  private readonly formDirective = inject(FormGroupDirective, { optional: true });

  readonly legend = input.required<string>();
  readonly hint = input<string | null>(null);
  /** The FormGroup or FormControl whose own errors belong to the whole group. */
  readonly control = input<AbstractControl | null>(null);
  readonly messages = input<ValidationMessages>({});
  /** Keep the legend for assistive technology only (e.g. a segmented control with a visible heading nearby). */
  readonly hideLegend = input(false, { transform: booleanAttribute });
  /** Forces the required marker; normally derived from the control's validators. */
  readonly required = input(false, { transform: booleanAttribute });
  /** Layout of the projected controls. */
  readonly contentClass = input('grid gap-2');

  protected readonly hintId = uniqueId('fieldset-hint');
  protected readonly errorId = uniqueId('fieldset-error');
  protected readonly state = signal<GroupState>(EMPTY);

  protected readonly isRequired = computed(() => this.required() || this.state().required);
  protected readonly describedBy = computed(
    () =>
      [this.hint() ? this.hintId : null, this.state().show ? this.errorId : null]
        .filter(Boolean)
        .join(' ') || null,
  );

  constructor() {
    effect((onCleanup) => {
      const control = this.control();
      if (!control) {
        this.state.set(EMPTY);
        return;
      }
      const sync = () =>
        this.state.set({
          errors: control.errors,
          show: !!control.errors && (control.touched || !!this.formDirective?.submitted),
          required: hasRequiredValidator(control),
        });
      sync();
      const submits = this.formDirective ? [this.formDirective.ngSubmit] : [];
      const subscription = merge(control.events, ...submits).subscribe(sync);
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
