import { booleanAttribute, Component, computed, input, signal } from '@angular/core';
import { FIELD, type FieldContext } from './field-context';
import type { FieldControl } from './field-control';
import { FieldErrors } from './field-errors';
import { uniqueId } from './id';
import type { ValidationMessages } from './validation';

/**
 * Label, hint, required marker and error message around one form control.
 * Ids, `for`, `aria-describedby`, `aria-invalid` and `aria-required` are
 * wired automatically to the projected appInput / appSelect / appCheckbox /
 * appSwitch element. The required marker follows the control's
 * `Validators.required`; the `required` input only forces it on.
 *
 * ```html
 * <app-field label="Property name" hint="Shown in calendars and alerts.">
 *   <input appInput formControlName="name" autocomplete="off" />
 * </app-field>
 * <app-field label="Block remaining nights" layout="inline">
 *   <input type="checkbox" appSwitch formControlName="enforceInExportFeeds" />
 * </app-field>
 * ```
 */
@Component({
  selector: 'app-field',
  imports: [FieldErrors],
  providers: [{ provide: FIELD, useExisting: Field }],
  host: { '[attr.data-layout]': 'layout()' },
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas: 'label' 'control' 'hint' 'error';
      row-gap: 0.375rem;
    }
    :host([data-layout='inline']) {
      grid-template-columns: auto minmax(0, 1fr);
      grid-template-areas: 'control label' '. hint' '. error';
      column-gap: 0.75rem;
      row-gap: 0.125rem;
      align-items: start;
    }
    .label {
      grid-area: label;
    }
    .control {
      grid-area: control;
      display: flex;
      min-width: 0;
    }
    :host([data-layout='inline']) .control {
      min-height: 1.25rem;
      align-items: center;
    }
    .hint {
      grid-area: hint;
    }
    .error {
      grid-area: error;
    }
  `,
  template: `
    <label class="label text-sm font-medium text-ink" [attr.for]="controlId()">
      {{ label() }}
      @if (isRequired()) {
        <span class="text-danger-700" aria-hidden="true">*</span>
      }
    </label>
    <div class="control"><ng-content /></div>
    @if (hint(); as text) {
      <p class="hint text-caption text-ink-subtle" [id]="hintId()">{{ text }}</p>
    }
    @if (control()?.invalid()) {
      <app-field-errors
        class="error"
        [id]="errorId"
        [errors]="control()?.errors() ?? null"
        [messages]="messages()"
      />
    }
  `,
})
export class Field implements FieldContext {
  readonly label = input.required<string>();
  readonly hint = input<string | null>(null);
  /** Forces the required marker and `aria-required`; normally derived from the validators. */
  readonly required = input(false, { transform: booleanAttribute });
  readonly layout = input<'stack' | 'inline'>('stack');
  /** Message overrides per validator key. */
  readonly messages = input<ValidationMessages>({});

  readonly generatedId = uniqueId('field');
  readonly errorId = `${this.generatedId}-error`;
  readonly hintId = computed(() => (this.hint() ? `${this.generatedId}-hint` : null));

  protected readonly control = signal<FieldControl | null>(null);
  protected readonly controlId = computed(() => this.control()?.id ?? this.generatedId);
  protected readonly isRequired = computed(() => this.control()?.required() ?? this.required());

  register(control: FieldControl): void {
    this.control.set(control);
  }
}
