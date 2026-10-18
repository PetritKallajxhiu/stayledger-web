import { Component, computed, input, model } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye } from '@ng-icons/lucide';
import { IconButton } from '../../ui/button';
import { passwordRules } from './password-rules';

/**
 * Show/hide toggle placed inside a password input's wrapper. Its name stays
 * "Show password" and `aria-pressed` reports the state, as recommended for
 * toggle buttons. Bind the input's type to `visible`:
 *
 * ```html
 * <div class="relative w-full">
 *   <input appInput class="pr-10" [type]="show() ? 'text' : 'password'" formControlName="password" />
 *   <app-password-toggle [(visible)]="show" />
 * </div>
 * ```
 */
@Component({
  selector: 'app-password-toggle',
  imports: [IconButton, NgIcon],
  viewProviders: [provideIcons({ lucideEye })],
  host: { class: 'absolute inset-y-0 right-0.5 flex items-center' },
  template: `
    <button
      type="button"
      [appIconButton]="label()"
      variant="ghost"
      size="sm"
      [attr.aria-pressed]="visible()"
      (click)="visible.set(!visible())"
    >
      <ng-icon [name]="visible() ? 'lucideEyeOff' : 'lucideEye'" aria-hidden="true" />
    </button>
  `,
})
export class PasswordToggle {
  readonly visible = model(false);
  readonly label = input('Show password');
}

/**
 * Live checklist of the password rules. Give the host a static `id` and
 * reference it from the input's `aria-describedby`, so the rules are read
 * with the field; each item says "done" or "not yet" in text, not only by
 * colour.
 */
@Component({
  selector: 'app-password-requirements',
  imports: [NgIcon],
  host: { class: 'block' },
  template: `
    <p class="sr-only">Password requirements:</p>
    <ul class="grid gap-1 text-caption">
      @for (rule of rules(); track rule.key) {
        <li
          class="flex items-center gap-1.5"
          [class.text-success-700]="rule.met"
          [class.text-ink-subtle]="!rule.met"
        >
          <ng-icon
            [name]="rule.met ? 'lucideCircleCheck' : 'lucideCircleDashed'"
            class="shrink-0"
            aria-hidden="true"
          />
          <span
            >{{ rule.label
            }}<span class="sr-only">{{ rule.met ? ': done.' : ': not yet.' }}</span></span
          >
        </li>
      }
    </ul>
  `,
})
export class PasswordRequirements {
  readonly password = input<string>('');
  readonly email = input<string | null>(null);

  protected readonly rules = computed(() =>
    passwordRules(this.password(), { email: this.email() }),
  );
}
