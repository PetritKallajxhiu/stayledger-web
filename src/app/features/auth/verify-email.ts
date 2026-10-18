import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  type OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  type AuthSession,
  PASSWORD_MAX_LENGTH,
  type VerifyEmailRequest,
} from '@stayledger/contracts';
import { type ApiError, toApiError } from '../../core/api/api';
import { SessionStore } from '../../core/auth/session-store';
import { AuthApi } from '../../core/data/auth-api';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Field } from '../../ui/field';
import { TextInput } from '../../ui/form-controls';
import { ToastService } from '../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../ui/validation';
import {
  AuthHeading,
  focusHeadingAfterRender,
  RATE_LIMITED_MESSAGE,
  VERIFY_LINK_LIFETIME,
} from './auth-heading';
import { PasswordToggle } from './password-input';
import { takePendingInvitation } from './pending-invitation';

/**
 * Verification tokens work once, so a repeated submission of the same token
 * and password while the first one is still running (a double submit, a page
 * re-created meanwhile) must reuse that request instead of failing with "link
 * already used" once it succeeds. Entries are dropped when the request
 * settles: a failed attempt may be retried, and passwords are not kept.
 */
const inFlight = new Map<string, Promise<AuthSession>>();

function verifyOnce(api: AuthApi, body: VerifyEmailRequest): Promise<AuthSession> {
  const key = JSON.stringify([body.token, body.password]);
  let request = inFlight.get(key);
  if (!request) {
    request = api.verifyEmail(body);
    inFlight.set(key, request);
    const forget = () => inFlight.delete(key);
    request.then(forget, forget);
  }
  return request;
}

type VerifyState = 'confirm' | 'invalid';

/** What went wrong on the last attempt, beyond a wrong password (shown on the field). */
export type VerifyIssue =
  { kind: 'locked' } | { kind: 'rate_limited' } | { kind: 'other'; message: string };

export function verifyIssue(error: ApiError): VerifyIssue {
  switch (error.code) {
    case 'account_locked':
      return { kind: 'locked' };
    case 'rate_limited':
      return { kind: 'rate_limited' };
    default:
      return { kind: 'other', message: error.message };
  }
}

/**
 * `/verify-email?token=`: asks for the password chosen at sign-up, then
 * confirms the address and signs the user in, continuing to `/app` (where
 * people without a workspace start onboarding) or back to the invitation they
 * signed up for. Needing the password means a link alone cannot activate an
 * account, for instance one sent after someone else signed up with the
 * address. Invalid, expired and used links offer a new one.
 */
@Component({
  selector: 'app-verify-email',
  imports: [
    AuthHeading,
    Button,
    Callout,
    Field,
    PasswordToggle,
    ReactiveFormsModule,
    RouterLink,
    TextInput,
  ],
  templateUrl: './verify-email.html',
})
export class VerifyEmail implements OnInit {
  private readonly authApi = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');

  readonly token = input<string>();

  protected readonly invalidLead = `Confirmation links work once and expire after ${VERIFY_LINK_LIFETIME}. Enter your email and we will send a fresh one.`;
  protected readonly rateLimitedMessage = RATE_LIMITED_MESSAGE;
  protected readonly state = signal<VerifyState>('confirm');

  protected readonly form = inject(NonNullableFormBuilder).group({
    password: ['', [Validators.required, Validators.maxLength(PASSWORD_MAX_LENGTH)]],
  });
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly issue = signal<VerifyIssue | null>(null);

  protected readonly resendForm = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  protected readonly sending = signal(false);
  protected readonly resendError = signal<string | null>(null);
  protected readonly sentTo = signal<string | null>(null);

  ngOnInit(): void {
    if (!this.token()?.trim()) {
      this.show('invalid');
      return;
    }
    // The page only asks for the password, so start there.
    const focusPassword = () => this.passwordInput()?.nativeElement.focus();
    afterNextRender({ write: focusPassword }, { injector: this.injector });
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
    this.issue.set(null);
    try {
      const session = await verifyOnce(this.authApi, {
        token,
        password: this.form.getRawValue().password,
      });
      this.session.set(session);
      this.toasts.success('Email confirmed', { message: 'Welcome to Stayledger.' });
      const invitation = takePendingInvitation();
      await this.router.navigateByUrl(
        invitation ? `/invite/${encodeURIComponent(invitation)}` : '/app',
        { replaceUrl: true },
      );
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'token_invalid') {
        this.show('invalid');
        return;
      }
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else if (apiError.code === 'validation_failed') {
        // Only the token can be malformed: the link was cut short or edited.
        this.show('invalid');
      } else {
        this.issue.set(verifyIssue(apiError));
      }
    } finally {
      this.submitting.set(false);
    }
  }

  protected async resend(formElement: HTMLFormElement): Promise<void> {
    if (this.sending()) return;
    if (this.resendForm.invalid) {
      this.resendForm.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const email = this.resendForm.getRawValue().email.trim();
    this.sending.set(true);
    this.resendError.set(null);
    this.sentTo.set(null);
    try {
      await this.authApi.resendVerification({ email });
      this.sentTo.set(email);
    } catch (error) {
      const apiError = toApiError(error);
      this.resendError.set(
        apiError.code === 'rate_limited' ? RATE_LIMITED_MESSAGE : apiError.message,
      );
    } finally {
      this.sending.set(false);
    }
  }

  private show(state: VerifyState): void {
    this.state.set(state);
    focusHeadingAfterRender(this.host, this.injector);
  }
}
