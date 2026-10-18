import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { ExportDestination, ExportFeed } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ExportFeedsApi } from '../../../../core/data/channels-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { Field } from '../../../../ui/field';
import { Fieldset } from '../../../../ui/fieldset';
import { Switch } from '../../../../ui/form-controls';
import { exportDestinationOptions } from './export-destinations';

export interface AddExportFeedData {
  orgId: string;
  propertyId: string;
  existing: readonly ExportFeed[];
}

/** Creates a hub link for one destination platform; closes with the new feed. */
@Component({
  selector: 'app-add-export-feed-dialog',
  imports: [Button, Callout, DialogLayout, Field, Fieldset, ReactiveFormsModule, Switch],
  template: `
    <app-dialog-layout
      heading="Add a hub link"
      description="Choose the platform that will read this link. Its own bookings are left out of the link, so they never come back to it as blocks."
    >
      <form
        id="add-export-feed-form"
        class="space-y-5"
        novalidate
        [formGroup]="form"
        (ngSubmit)="save()"
      >
        @if (formError(); as message) {
          <app-callout tone="danger" role="alert">{{ message }}</app-callout>
        }
        <app-fieldset
          legend="Platform"
          contentClass="grid gap-2 sm:grid-cols-2"
          [control]="form.controls.destination"
          [messages]="{ required: 'Choose where you will paste the link.' }"
        >
          @for (option of options; track option.value) {
            <label class="ui-radio-card">
              <input type="radio" formControlName="destination" [value]="option.value" />
              <span class="min-w-0">
                <span class="block font-medium text-ink">{{ option.label }}</span>
                <span class="mt-0.5 block text-xs text-ink-subtle">{{ option.note }}</span>
              </span>
            </label>
          }
        </app-fieldset>
        <app-field
          label="Include blocked dates"
          layout="inline"
          hint="Also shares owner stays, maintenance and dates blocked on other platforms, not only bookings. Recommended."
        >
          <input type="checkbox" appSwitch formControlName="includeBlocks" />
        </app-field>
      </form>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Cancel</button>
        <button
          type="submit"
          form="add-export-feed-form"
          appButton
          variant="primary"
          [loading]="saving()"
        >
          Create link
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class AddExportFeedDialog {
  protected readonly ref = inject<DialogRef<ExportFeed>>(DialogRef);
  private readonly data = inject<AddExportFeedData>(DIALOG_DATA);
  private readonly api = inject(ExportFeedsApi);

  protected readonly options = exportDestinationOptions(this.data.existing);
  protected readonly form = inject(NonNullableFormBuilder).group({
    destination: [null as ExportDestination | null, Validators.required],
    includeBlocks: [true],
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected async save(): Promise<void> {
    const { destination, includeBlocks } = this.form.getRawValue();
    if (this.saving()) return;
    this.formError.set(null);
    if (!destination) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      const feed = await this.api.create(this.data.orgId, {
        propertyId: this.data.propertyId,
        destination,
        includeBlocks,
      });
      this.ref.close(feed);
    } catch (error) {
      this.formError.set(toApiError(error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
