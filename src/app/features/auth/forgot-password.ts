import { Component, ElementRef, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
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
  RESET_LINK_LIFETIME,
} from './auth-heading';

/**
 * `/forgot-password`: asks for an email and always shows the same
 * confirmation, so the page cannot be used to find out who has an account.
 */
@Component({
  selector: 'app-forgot-password',
  imports: [AuthHeading, Button, Callout, Field, ReactiveFormsModule, RouterLink, TextInput],
  template: `
    @if (sentTo(); as address) {
      <app-auth-heading heading="Check your inbox" />
      <div class="space-y-3 text-sm text-ink-muted">
        <p>
          If an account exists for <strong class="font-medium text-ink">{{ address }}</strong
          >, we have sent a link to choose a new password. It works once and expires in
          {{ resetLinkLifetime }}.
        </p>
        <p>
          Nothing after a few minutes? Check your spam folder, or
          <button type="button" appButton variant="link" (click)="tryAgain()">
            try another address</button
          >.
        </p>
      </div>
    } @else {
      <app-auth-heading
        heading="Reset your password"
        description="Enter the email you sign in with and we will send you a link to choose a new password."
      />
      @if (formError(); as message) {
        <app-callout class="mb-5" tone="danger" role="alert">{{ message }}</app-callout>
      }
      <form #formEl class="space-y-4" [formGroup]="form" (ngSubmit)="submit(formEl)">
        <app-field label="Email address">
          <input
            appInput
            type="email"
            formControlName="email"
            autocomplete="email"
            inputmode="email"
            spellcheck="false"
          />
        </app-field>
        <button type="submit" appButton variant="primary" class="w-full" [loading]="submitting()">
          Send reset link
        </button>
      </form>
    }
    <p class="mt-6 border-t border-line pt-5 text-center text-sm text-ink-muted">
      Remembered it? <a routerLink="/signin" class="ui-link">Back to sign in</a>
    </p>
  `,
})
export class ForgotPassword {
  private readonly authApi = inject(AuthApi);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  protected readonly resetLinkLifetime = RESET_LINK_LIFETIME;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly sentTo = signal<string | null>(null);

  protected async submit(formElement: HTMLFormElement): Promise<void> {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const email = this.form.getRawValue().email.trim();
    this.submitting.set(true);
    this.formError.set(null);
    try {
      await this.authApi.forgotPassword({ email });
      this.sentTo.set(email);
      focusHeadingAfterRender(this.host, this.injector);
    } catch (error) {
      const apiError = toApiError(error);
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

  protected tryAgain(): void {
    this.sentTo.set(null);
    focusHeadingAfterRender(this.host, this.injector);
  }
}
