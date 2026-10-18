import { Directive } from '@angular/core';
import { FieldControl } from './field-control';

/**
 * Native form elements styled by the design system. They stay native, so
 * `formControlName`, `formControl` and browser autofill work unchanged.
 */

/** `<input appInput>` and `<textarea appInput>`. Add `data-mono` for codes and URLs. */
@Directive({
  selector: 'input[appInput], textarea[appInput]',
  hostDirectives: [FieldControl],
  host: { class: 'ui-input' },
})
export class TextInput {}

/** `<select appSelect>` with native options. */
@Directive({
  selector: 'select[appSelect]',
  hostDirectives: [FieldControl],
  host: { class: 'ui-select' },
})
export class SelectInput {}

/** `<input type="checkbox" appCheckbox>` or `<input type="radio" appRadio>`. */
@Directive({
  selector: 'input[type=checkbox][appCheckbox], input[type=radio][appRadio]',
  hostDirectives: [FieldControl],
  host: { class: 'ui-checkbox' },
})
export class Checkbox {}

/**
 * `<input type="checkbox" appSwitch>`: an on/off setting that applies
 * immediately or on save. Announced as a switch; Space toggles it.
 */
@Directive({
  selector: 'input[type=checkbox][appSwitch]',
  hostDirectives: [FieldControl],
  host: { class: 'ui-switch', role: 'switch' },
})
export class Switch {}
