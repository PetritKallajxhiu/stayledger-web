import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type Invitation,
  INVITATION_TTL_DAYS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type Role,
} from '@stayledger/contracts';
import { toApiError } from '../../../core/api/api';
import { MembersApi } from '../../../core/data/organizations-api';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { DialogLayout } from '../../../ui/dialog-layout';
import { Field } from '../../../ui/field';
import { Fieldset } from '../../../ui/fieldset';
import { TextInput } from '../../../ui/form-controls';
import { SERVER_ERROR_KEY, applyServerErrors, focusFirstInvalid } from '../../../ui/validation';
import { assignableRoles, defaultInviteRole } from './role-options';

export interface InviteDialogData {
  orgId: string;
  organizationName: string;
  /** The inviting member's role: they can only grant roles up to their own. */
  actorRole: Role;
}

interface FormProblem {
  heading: string | null;
  message: string;
}

/** "Invite a teammate": email and role (limited to roles the inviter may grant). Closes with the invitation. */
@Component({
  selector: 'app-invite-dialog',
  imports: [Button, Callout, DialogLayout, Field, Fieldset, ReactiveFormsModule, TextInput],
  template: `
    <app-dialog-layout heading="Invite a teammate" [description]="description">
      <form
        #formEl
        id="invite-member-form"
        class="space-y-5"
        [formGroup]="form"
        (ngSubmit)="submit(formEl)"
      >
        @if (problem(); as p) {
          <app-callout tone="danger" role="alert" [heading]="p.heading">{{
            p.message
          }}</app-callout>
        }
        <app-field label="Email address">
          <input
            appInput
            type="email"
            formControlName="email"
            autocomplete="off"
            inputmode="email"
            spellcheck="false"
          />
        </app-field>
        <app-fieldset legend="Role" [control]="form.controls.role">
          @for (role of roles; track role) {
            <label class="ui-radio-card">
              <input type="radio" formControlName="role" [value]="role" />
              <span class="min-w-0">
                <span class="block text-sm font-medium text-ink">{{ labels[role] }}</span>
                <span class="mt-0.5 block text-caption text-ink-muted">{{
                  descriptions[role]
                }}</span>
              </span>
            </label>
          }
        </app-fieldset>
      </form>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Cancel</button>
        <button
          type="submit"
          form="invite-member-form"
          appButton
          variant="primary"
          [loading]="saving()"
        >
          Send invitation
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class InviteDialog {
  protected readonly ref = inject<DialogRef<Invitation>>(DialogRef);
  private readonly data = inject<InviteDialogData>(DIALOG_DATA);
  private readonly membersApi = inject(MembersApi);
  private readonly injector = inject(Injector);

  protected readonly description = `We email them a link to join ${this.data.organizationName}. It works for ${INVITATION_TTL_DAYS} days.`;
  protected readonly roles = assignableRoles(this.data.actorRole);
  protected readonly labels = ROLE_LABELS;
  protected readonly descriptions = ROLE_DESCRIPTIONS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    role: [defaultInviteRole(this.data.actorRole), [Validators.required]],
  });
  protected readonly saving = signal(false);
  protected readonly problem = signal<FormProblem | null>(null);

  protected async submit(formElement: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const { email, role } = this.form.getRawValue();
    this.saving.set(true);
    this.problem.set(null);
    try {
      const invitation = await this.membersApi.invite(this.data.orgId, {
        email: email.trim(),
        role,
      });
      this.ref.close(invitation);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'conflict') {
        // Already a member, or already invited: the message names the address.
        const control = this.form.controls.email;
        control.setErrors({ [SERVER_ERROR_KEY]: apiError.message });
        control.markAsTouched();
        focusFirstInvalid(formElement, this.injector);
      } else if (apiError.code === 'plan_limit_reached') {
        this.problem.set({
          heading: 'No team seats left on this plan',
          message: `${apiError.message} Members and pending invitations both use a seat, so revoking an unused invitation frees one.`,
        });
      } else {
        const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
        if (apiError.fieldErrors.length && !unmatched.length) {
          focusFirstInvalid(formElement, this.injector);
        } else {
          this.problem.set({ heading: null, message: unmatched.join(' ') || apiError.message });
        }
      }
    } finally {
      this.saving.set(false);
    }
  }
}
