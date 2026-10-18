import { Component, computed, inject, Injector, output, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { SessionStore } from '../../../core/auth/session-store';
import { AccountApi } from '../../../core/data/auth-api';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { Card } from '../../../ui/card';
import { Field } from '../../../ui/field';
import { TextInput } from '../../../ui/form-controls';
import { ToastService } from '../../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../../ui/validation';
import { RATE_LIMITED_MESSAGE } from '../../auth/auth-heading';
import { PasswordRequirements, PasswordToggle } from '../../auth/password-input';
import { matchesControl, passwordValidator } from '../../auth/password-rules';

/** Change password: current, new (with live rules) and confirmation. Signs out other devices. */
@Component({
  selector: 'app-password-card',
  imports: [
    Button,
    Callout,
    Card,
    Field,
    PasswordRequirements,
    PasswordToggle,
    ReactiveFormsModule,
    TextInput,
  ],
  template: `
    <app-card
      heading="Password"
      description="Changing your password signs you out on every other device. This one stays signed in."
    >
      <form #formEl class="max-w-md space-y-4" [formGroup]="form" (ngSubmit)="save(formEl)">
        @if (formError(); as message) {
          <app-callout tone="danger" role="alert">{{ message }}</app-callout>
        }
        <app-field label="Current password">
          <div class="relative w-full">
            <input
              appInput
              class="pr-10"
              formControlName="currentPassword"
              autocomplete="current-password"
              [type]="showCurrent() ? 'text' : 'password'"
            />
            <app-password-toggle label="Show current password" [(visible)]="showCurrent" />
          </div>
        </app-field>

        <div>
          <app-field label="New password">
            <div class="relative w-full">
              <input
                appInput
                class="pr-10"
                formControlName="newPassword"
                autocomplete="new-password"
                aria-describedby="account-password-rules"
                [type]="showNew() ? 'text' : 'password'"
              />
              <app-password-toggle label="Show new password" [(visible)]="showNew" />
            </div>
          </app-field>
          <app-password-requirements
            id="account-password-rules"
            class="mt-2"
            [password]="newPassword()"
            [email]="email()"
          />
        </div>

        <app-field label="Confirm new password">
          <input
            appInput
            formControlName="confirm"
            autocomplete="new-password"
            [type]="showNew() ? 'text' : 'password'"
          />
        </app-field>

        <button type="submit" appButton [loading]="saving()">Change password</button>
      </form>
    </app-card>
  `,
})
export class PasswordCard {
  private readonly accountApi = inject(AccountApi);
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);

  /** Emitted after a change, when other sessions have been signed out. */
  readonly changed = output();

  protected readonly email = computed(() => this.session.user()?.email ?? null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    currentPassword: ['', [Validators.required, Validators.maxLength(PASSWORD_MAX_LENGTH)]],
    newPassword: [
      '',
      [
        Validators.required,
        Validators.minLength(PASSWORD_MIN_LENGTH),
        Validators.maxLength(PASSWORD_MAX_LENGTH),
        passwordValidator(() => ({ email: this.session.user()?.email })),
      ],
    ],
    confirm: ['', [Validators.required, matchesControl('newPassword')]],
  });
  protected readonly newPassword = toSignal(this.form.controls.newPassword.valueChanges, {
    initialValue: '',
  });
  protected readonly showCurrent = signal(false);
  protected readonly showNew = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    this.form.controls.newPassword.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const confirm = this.form.controls.confirm;
      if (confirm.value) confirm.updateValueAndValidity();
    });
  }

  protected async save(formElement: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    try {
      await this.accountApi.changePassword({ currentPassword, newPassword });
      this.form.reset();
      this.showCurrent.set(false);
      this.showNew.set(false);
      this.toasts.success('Password changed', {
        message: 'Other devices were signed out. This one stays signed in.',
      });
      this.changed.emit();
    } catch (error) {
      const apiError = toApiError(error);
      // The API reports a wrong current password on `currentPassword`.
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.formError.set(
          apiError.code === 'rate_limited'
            ? RATE_LIMITED_MESSAGE
            : unmatched.join(' ') || apiError.message,
        );
      }
    } finally {
      this.saving.set(false);
    }
  }
}
