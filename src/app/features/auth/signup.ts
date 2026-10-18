import { Component, ElementRef, inject, Injector, input, type OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMailCheck } from '@ng-icons/lucide';
import {
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  TRIAL_DAYS,
} from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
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
  VERIFY_LINK_LIFETIME,
} from './auth-heading';
import { PasswordRequirements, PasswordToggle } from './password-input';
import { passwordValidator } from './password-rules';
import { ResendVerification } from './resend-verification';

/**
 * `/signup(?email)`: name, email and password, then a "Check your inbox"
 * state. The API answers the same way for new and existing addresses, so
 * the page never reveals whether an account exists.
 */
@Component({
  selector: 'app-signup',
  imports: [
    AuthHeading,
    Button,
    Callout,
    Field,
    NgIcon,
    PasswordRequirements,
    PasswordToggle,
    ReactiveFormsModule,
    ResendVerification,
    RouterLink,
    TextInput,
  ],
  viewProviders: [provideIcons({ lucideMailCheck })],
  templateUrl: './signup.html',
})
export class SignUp implements OnInit {
  private readonly authApi = inject(AuthApi);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  /** Prefills the address, e.g. from an invitation (`?email=`). */
  readonly email = input<string>();

  protected readonly lead = `Every new workspace starts with a ${TRIAL_DAYS}-day trial with everything included. No card needed.`;
  protected readonly verifyLinkLifetime = VERIFY_LINK_LIFETIME;
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly emailControl = this.fb.control('', [
    Validators.required,
    Validators.email,
    Validators.maxLength(254),
  ]);
  protected readonly form = this.fb.group({
    name: [
      '',
      [Validators.required, Validators.pattern(/\S/), Validators.maxLength(NAME_MAX_LENGTH)],
    ],
    email: this.emailControl,
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(PASSWORD_MIN_LENGTH),
        Validators.maxLength(PASSWORD_MAX_LENGTH),
        passwordValidator(() => ({ email: this.emailControl.value })),
      ],
    ],
  });
  protected readonly password = toSignal(this.form.controls.password.valueChanges, {
    initialValue: '',
  });
  protected readonly typedEmail = toSignal(this.form.controls.email.valueChanges, {
    initialValue: '',
  });
  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  /** The address we sent the link to; switches the page to "Check your inbox". */
  protected readonly sentTo = signal<string | null>(null);

  constructor() {
    // The password must not contain the email name, so re-check it when the email changes.
    this.form.controls.email.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.password.updateValueAndValidity());
  }

  ngOnInit(): void {
    const email = this.email()?.trim();
    if (email) this.form.controls.email.setValue(email);
  }

  protected async submit(formElement: HTMLFormElement): Promise<void> {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    this.submitting.set(true);
    this.formError.set(null);
    const { name, email, password } = this.form.getRawValue();
    try {
      await this.authApi.signUp({ name: name.trim(), email: email.trim(), password });
      this.sentTo.set(email.trim());
      focusHeadingAfterRender(this.host, this.injector);
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else if (apiError.code === 'rate_limited') {
        this.formError.set(RATE_LIMITED_MESSAGE);
      } else {
        this.formError.set(unmatched.join(' ') || apiError.message);
      }
    } finally {
      this.submitting.set(false);
    }
  }

  /** Back to the form to fix a mistyped address; every field keeps its value. */
  protected useDifferentEmail(): void {
    this.sentTo.set(null);
    focusHeadingAfterRender(this.host, this.injector);
  }
}
