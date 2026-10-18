import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject, Injector, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import type { Property } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { PropertiesApi } from '../../../../core/data/properties-api';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { DialogLayout } from '../../../../ui/dialog-layout';
import { applyServerErrors, focusFirstInvalid } from '../../../../ui/validation';
import { PropertyFields } from '../../form/property-fields';
import { createPropertyForm, fromProperty, toPropertyRequest } from '../../form/property-form';

export interface PropertyEditData {
  orgId: string;
  property: Property;
}

/** Edits a property's details; closes with the saved property. */
@Component({
  selector: 'app-property-edit-dialog',
  imports: [Button, Callout, DialogLayout, PropertyFields, ReactiveFormsModule],
  template: `
    <app-dialog-layout heading="Edit property details">
      <form
        #formEl
        id="property-edit-form"
        class="space-y-6"
        novalidate
        [formGroup]="form"
        (ngSubmit)="save(formEl)"
      >
        @if (formError(); as message) {
          <app-callout tone="danger" role="alert">{{ message }}</app-callout>
        }
        <app-property-fields [form]="form" />
      </form>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close()">Cancel</button>
        <button
          type="submit"
          form="property-edit-form"
          appButton
          variant="primary"
          [loading]="saving()"
        >
          Save changes
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class PropertyEditDialog {
  protected readonly ref = inject<DialogRef<Property>>(DialogRef);
  private readonly data = inject<PropertyEditData>(DIALOG_DATA);
  private readonly api = inject(PropertiesApi);
  private readonly injector = inject(Injector);

  protected readonly form = createPropertyForm(inject(NonNullableFormBuilder), {
    timezone: this.data.property.timezone,
    country: this.data.property.address.country,
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    this.form.setValue(fromProperty(this.data.property));
  }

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
      const updated = await this.api.update(
        this.data.orgId,
        this.data.property.id,
        toPropertyRequest(this.form.getRawValue()),
      );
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
