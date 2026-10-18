import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CHANNEL_CATALOG, type ChannelConnection } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { Field } from '../../../../ui/field';
import { TextInput } from '../../../../ui/form-controls';
import { applyServerErrors, focusFirstInvalid } from '../../../../ui/validation';
import { feedUrlValidator } from './connect-flow';

export interface ConnectionDialogData {
  orgId: string;
  connection: ChannelConnection;
}

/**
 * Swaps the export link of a connection, typically after the platform
 * reset it. Imported entries stay; a sync with the new link starts at once.
 */
@Component({
  selector: 'app-replace-link-dialog',
  imports: [Button, Callout, DialogLayout, Field, ReactiveFormsModule, TextInput],
  template: `
    <app-dialog-layout
      [heading]="'Replace the ' + platform().name + ' calendar link'"
      description="Platforms issue a new export link when you reset it there, and some do when a listing is unpublished or moved to another account. The old link then stops working and this calendar shows as failing."
    >
      <form
        #formEl
        id="replace-link-form"
        class="space-y-4"
        novalidate
        [formGroup]="form"
        (ngSubmit)="save(formEl)"
      >
        @if (formError(); as message) {
          <app-callout tone="danger" role="alert">{{ message }}</app-callout>
        }
        <p class="text-sm">
          <span class="font-medium text-ink">Where to find the new link:</span>
          {{ platform().ical.exportLinkLocation }}
        </p>
        <app-field
          label="New calendar link"
          [hint]="
            'Replaces ' +
            data.connection.urlHint +
            '. Imported entries stay, and a sync with the new link starts right away.'
          "
        >
          <input
            appInput
            data-mono
            type="url"
            formControlName="url"
            autocomplete="off"
            spellcheck="false"
            placeholder="https://"
          />
        </app-field>
      </form>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Cancel</button>
        <button
          type="submit"
          form="replace-link-form"
          appButton
          variant="primary"
          [loading]="saving()"
        >
          Replace link
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class ReplaceLinkDialog {
  protected readonly ref = inject<DialogRef<ChannelConnection>>(DialogRef);
  protected readonly data = inject<ConnectionDialogData>(DIALOG_DATA);
  private readonly api = inject(ConnectionsApi);
  private readonly injector = inject(Injector);

  protected readonly platform = computed(() => CHANNEL_CATALOG[this.data.connection.channel]);
  protected readonly form = inject(NonNullableFormBuilder).group({
    url: ['', [Validators.required, feedUrlValidator]],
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
    this.ref.disableClose = true;
    try {
      const updated = await this.api.update(this.data.orgId, this.data.connection.id, {
        url: this.form.controls.url.value.trim(),
      });
      this.form.reset();
      this.ref.close(updated);
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, apiError.fieldErrors);
      if (unmatched.length) this.formError.set(unmatched.join(' '));
      else if (!apiError.fieldErrors.length) this.formError.set(apiError.message);
      focusFirstInvalid(formEl, this.injector);
    } finally {
      this.saving.set(false);
      this.ref.disableClose = false;
    }
  }
}
