import { Component, ElementRef, inject, Injector, input, type OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Field } from '../../ui/field';
import { TextInput } from '../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../ui/validation';
import {
  AuthHeading,
  focusHeadingAfterRender,
  RATE_LIMITED_MESSAGE,
  RESET_LINK_LIFETIME,
} from './auth-heading';
import { PasswordRequirements, PasswordToggle } from './password-input';
import { matchesControl, passwordValidator } from './password-rules';

type ResetState = 'form' | 'done' | 'invalid';

/**
 * `/reset-password?token=`: choose a new password from an emailed link. The
 * API signs the account out everywhere afterwards, so the page says so and
 * offers sign-in.
 */
@Component({
  selector: 'app-reset-password',
  imports: [
    AuthHeading,
    Button,
    Callout,
    Field,
    PasswordRequirements,
    PasswordToggle,
    ReactiveFormsModule,
    RouterLink,
    TextInput,
  ],
  templateUrl: './reset-password.html',
})
export class ResetPassword implements OnInit {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly token = input<string>();

  protected readonly invalidLead = `Reset links work once and expire after ${RESET_LINK_LIFETIME}. Request a new one and use the latest email.`;
  protected readonly form = inject(NonNullableFormBuilder).group({
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(PASSWORD_MIN_LENGTH),
        Validators.maxLength(PASSWORD_MAX_LENGTH),
        passwordValidator(),
      ],
    ],
    confirm: ['', [Validators.required, matchesControl('password')]],
  });
  protected readonly password = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly state = signal<ResetState>('form');

  constructor() {
    this.form.controls.password.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const confirm = this.form.controls.confirm;
      if (confirm.value) confirm.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    if (!this.token()?.trim()) this.state.set('invalid');
  }

  protected async submit(formElement: HTMLFormElement): Promise<void> {
    const token = this.token()?.trim();
    if (this.submitting() || !token) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    try {
      await this.authApi.resetPassword({ token, password: this.form.getRawValue().password });
      // Every session was revoked, possibly including one in this browser.
      this.session.refresh().catch(() => this.session.markSignedOut());
      this.show('done');
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'token_invalid') {
        this.show('invalid');
        return;
      }
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.formError.set(
          apiError.code === 'rate_limited' ? RATE_LIMITED_MESSAGE : apiError.message,
        );
      }
    } finally {
      this.submitting.set(false);
    }
  }

  private show(state: ResetState): void {
    this.state.set(state);
    focusHeadingAfterRender(this.host, this.injector);
  }
}
