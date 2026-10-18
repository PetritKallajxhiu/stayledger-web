import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  HostAttributeToken,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  FormGroupDirective,
  NgControl,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { merge } from 'rxjs';
import { FIELD } from './field-context';

interface ControlState {
  invalid: boolean;
  errors: ValidationErrors | null;
  /** The control carries `Validators.required` or `Validators.requiredTrue`. */
  required: boolean;
}

/** True when the control's validators include `required` or `requiredTrue`. */
export function hasRequiredValidator(control: AbstractControl): boolean {
  return control.hasValidator(Validators.required) || control.hasValidator(Validators.requiredTrue);
}

/**
 * Shared behaviour of every form control directive (appInput, appSelect,
 * appCheckbox, appSwitch): links the element to its surrounding <app-field>
 * (id, aria-describedby, aria-required) and mirrors the Reactive Forms
 * control state into signals so `aria-invalid` updates in zoneless,
 * OnPush views. Errors show once the control is touched or the form was
 * submitted. "Required" follows the control's validators, so the marker
 * can never drift from validation.
 */
@Directive({
  host: {
    '[attr.id]': 'id',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '[attr.aria-required]': 'required() ? "true" : null',
  },
})
export class FieldControl {
  protected readonly field = inject(FIELD, { optional: true });
  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly formDirective = inject(FormGroupDirective, { optional: true });
  private readonly ownDescribedBy = inject(new HostAttributeToken('aria-describedby'), {
    optional: true,
  });
  private readonly destroyRef = inject(DestroyRef);

  readonly id =
    inject(new HostAttributeToken('id'), { optional: true }) ?? this.field?.generatedId ?? null;

  private readonly state = signal<ControlState>({ invalid: false, errors: null, required: false });
  readonly invalid = computed(() => this.state().invalid);
  readonly errors = computed(() => this.state().errors);
  readonly required = computed(() => this.state().required || (this.field?.required() ?? false));

  protected readonly describedBy = computed(() => {
    const ids = [
      this.ownDescribedBy,
      this.field?.hintId(),
      this.invalid() ? this.field?.errorId : null,
    ];
    return ids.filter(Boolean).join(' ') || null;
  });

  constructor() {
    this.field?.register(this);
    // FormControlName resolves its control during the first change detection.
    afterNextRender(() => {
      const control = this.ngControl?.control;
      if (control) this.track(control);
    });
  }

  private track(control: AbstractControl): void {
    const sync = () =>
      this.state.set({
        invalid: control.invalid && (control.touched || !!this.formDirective?.submitted),
        errors: control.errors,
        required: hasRequiredValidator(control),
      });
    sync();
    const submits = this.formDirective ? [this.formDirective.ngSubmit] : [];
    merge(control.events, ...submits)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(sync);
  }
}
