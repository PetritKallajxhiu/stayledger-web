import { InjectionToken, type Signal } from '@angular/core';
import type { FieldControl } from './field-control';

/** What a form control needs from its surrounding <app-field>. */
export interface FieldContext {
  readonly generatedId: string;
  readonly errorId: string;
  readonly hintId: Signal<string | null>;
  /** The `required` input: forces the marker on even without a required validator. */
  readonly required: Signal<boolean>;
  register(control: FieldControl): void;
}

export const FIELD = new InjectionToken<FieldContext>('FIELD');
