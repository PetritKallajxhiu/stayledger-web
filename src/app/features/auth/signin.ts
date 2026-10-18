import { Component, inject, Injector, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PASSWORD_MAX_LENGTH } from '@stayledger/contracts';
import { type ApiError, toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Field } from '../../ui/field';
import { TextInput } from '../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../ui/validation';
import { AuthHeading, RATE_LIMITED_MESSAGE, VERIFY_LINK_LIFETIME } from './auth-heading';
import { PasswordToggle } from './password-input';
import { ResendVerification } from './resend-verification';
import { safeReturnUrl } from './return-url';

/** What went wrong on the last sign-in attempt, in terms the page can explain. */
export type SignInIssue =
  | { kind: 'credentials'; message: string }
  | { kind: 'unverified'; email: string }
  | { kind: 'locked' }
  | { kind: 'rate_limited' }
  | { kind: 'other'; message: string };

export function signInIssue(error: ApiError, email: string): SignInIssue {
  switch (error.code) {
    case 'invalid_credentials':
      return { kind: 'credentials', message: error.message };
    case 'email_not_verified':
      return { kind: 'unverified', email };
    case 'account_locked':
      return { kind: 'locked' };
    case 'rate_limited':
      return { kind: 'rate_limited' };
    default:
      return { kind: 'other', message: error.message };
  }
}

/** `/signin(?returnUrl&expired)`: email and password, with every failure explained in place. */
@Component({
  selector: 'app-signin',
  imports: [
    AuthHeading,
    Button,
    Callout,
    Field,
    PasswordToggle,
    ReactiveFormsModule,
    ResendVerification,
    RouterLink,
    TextInput,
  ],
  templateUrl: './signin.html',
})
export class SignIn {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  /** Query parameters (component input binding). */
  readonly returnUrl = input<string>();
  readonly expired = input<string>();

  protected readonly rateLimitedMessage = RATE_LIMITED_MESSAGE;
  protected readonly verifyLinkLifetime = VERIFY_LINK_LIFETIME;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(PASSWORD_MAX_LENGTH)]],
  });
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly issue = signal<SignInIssue | null>(null);

  protected async submit(formElement: HTMLFormElement): Promise<void> {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    this.submitting.set(true);
    this.issue.set(null);
    const { email, password } = this.form.getRawValue();
    try {
      const session = await this.authApi.signIn({ email: email.trim(), password });
      this.session.set(session);
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.issue.set(signInIssue(apiError, email.trim()));
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
