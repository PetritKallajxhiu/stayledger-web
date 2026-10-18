import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { channelName, type ChannelConnection } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { Field } from '../../../../ui/field';
import { TextInput } from '../../../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../../../ui/validation';
import { CONNECTION_LABEL_MAX_LENGTH } from './connect-flow';
import type { ConnectionDialogData } from './replace-link-dialog';

/** Sets or clears the label that tells two calendars from the same platform apart. */
@Component({
  selector: 'app-rename-connection-dialog',
  imports: [Button, Callout, DialogLayout, Field, ReactiveFormsModule, TextInput],
  template: `
    <app-dialog-layout [heading]="'Rename the ' + platform + ' calendar'">
      <form
        #formEl
        id="rename-connection-form"
        class="space-y-4"
        novalidate
        [formGroup]="form"
        (ngSubmit)="save(formEl)"
      >
        @if (formError(); as message) {
          <app-callout tone="danger" role="alert">{{ message }}</app-callout>
        }
        <app-field label="Label" hint="Leave empty to show just the platform name.">
          <input appInput formControlName="label" autocomplete="off" />
        </app-field>
      </form>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Cancel</button>
        <button
          type="submit"
          form="rename-connection-form"
          appButton
          variant="primary"
          [loading]="saving()"
        >
          Save label
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class RenameConnectionDialog {
  protected readonly ref = inject<DialogRef<ChannelConnection>>(DialogRef);
  private readonly data = inject<ConnectionDialogData>(DIALOG_DATA);
  private readonly api = inject(ConnectionsApi);
  private readonly injector = inject(Injector);

  protected readonly platform = channelName(this.data.connection.channel);
  protected readonly form = inject(NonNullableFormBuilder).group({
    label: [this.data.connection.label ?? '', Validators.maxLength(CONNECTION_LABEL_MAX_LENGTH)],
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected async save(formEl: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formEl, this.injector);
      return;
    }
    this.saving.set(true);
    try {
      const label = this.form.controls.label.value.trim();
      const updated = await this.api.update(this.data.orgId, this.data.connection.id, {
        label: label || null,
      });
      this.ref.close(updated);
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (unmatched.length) this.formError.set(unmatched.join(' '));
      else if (!apiError.fieldErrors.length) this.formError.set(apiError.message);
    } finally {
      this.saving.set(false);
    }
  }
}
