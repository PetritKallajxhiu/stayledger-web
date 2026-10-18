import { Component, computed, input } from '@angular/core';
import type { ValidationErrors } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { validationMessage, type ValidationMessages } from './validation';

/**
 * One actionable error message for a set of validation errors. <app-field>
 * renders it for its control; use it directly for group-level errors:
 *
 * ```html
 * @if (form.touched && form.errors) {
 *   <app-field-errors [errors]="form.errors" [messages]="{ dateOrder: 'Check-out must be after check-in.' }" />
 * }
 * ```
 */
@Component({
  selector: 'app-field-errors',
  imports: [NgIcon],
  host: { class: 'block' },
  template: `
    @if (message(); as text) {
      <p class="flex items-start gap-1.5 text-caption text-danger-700">
        <ng-icon name="lucideCircleAlert" class="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{{ text }}</span>
      </p>
    }
  `,
})
export class FieldErrors {
  readonly errors = input<ValidationErrors | null>(null);
  readonly messages = input<ValidationMessages>({});

  protected readonly message = computed(() => validationMessage(this.errors(), this.messages()));
}
