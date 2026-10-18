import { Component, computed, inject, Injector, type OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NAME_MAX_LENGTH } from '@stayledger/contracts';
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

/** Your display name, and the email you sign in with (read-only). */
@Component({
  selector: 'app-profile-card',
  imports: [Button, Callout, Card, Field, ReactiveFormsModule, TextInput],
  template: `
    <app-card heading="Profile" description="How you appear to your team in every workspace.">
      <form #formEl [formGroup]="form" (ngSubmit)="save(formEl)">
        @if (formError(); as message) {
          <app-callout class="mb-5" tone="danger" role="alert">{{ message }}</app-callout>
        }
        <div class="grid gap-4 sm:grid-cols-2">
          <app-field label="Name" [messages]="{ pattern: 'Enter your name.' }">
            <input appInput formControlName="name" autocomplete="name" />
          </app-field>
          <app-field
            label="Email address"
            hint="You sign in with this address. It cannot be changed here."
          >
            <input appInput type="email" readonly [value]="email()" />
          </app-field>
        </div>
        <button type="submit" appButton class="mt-5" [loading]="saving()">Save profile</button>
      </form>
    </app-card>
  `,
})
export class ProfileCard implements OnInit {
  private readonly accountApi = inject(AccountApi);
  private readonly session = inject(SessionStore);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);

  protected readonly email = computed(() => this.session.user()?.email ?? '');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [
      '',
      [Validators.required, Validators.pattern(/\S/), Validators.maxLength(NAME_MAX_LENGTH)],
    ],
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  ngOnInit(): void {
    this.form.reset({ name: this.session.user()?.name ?? '' });
  }

  protected async save(formElement: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const name = this.form.getRawValue().name.trim();
    this.saving.set(true);
    this.formError.set(null);
    try {
      await this.accountApi.updateProfile({ name });
      await this.session.refresh();
      this.form.reset({ name });
      this.toasts.success('Profile saved');
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (apiError.fieldErrors.length && !unmatched.length) {
        focusFirstInvalid(formElement, this.injector);
      } else {
        this.formError.set(unmatched.join(' ') || apiError.message);
      }
    } finally {
      this.saving.set(false);
    }
  }
}
