import { Component, computed, inject, input } from '@angular/core';
import { ControlContainer, ReactiveFormsModule } from '@angular/forms';
import { PROPERTY_COLORS, UNIT_TYPE_LABELS, UNIT_TYPES } from '@stayledger/contracts';
import { Field } from '../../../ui/field';
import { Fieldset } from '../../../ui/fieldset';
import { Checkbox, SelectInput, TextInput } from '../../../ui/form-controls';
import { countryGroups, timeZoneGroups } from '../../../shared/locale/region-options';
import {
  PROPERTY_COLOR_NAMES,
  PROPERTY_LIMITS,
  type PropertyColor,
  type PropertyForm,
} from './property-form';

interface Swatch {
  value: string;
  name: string;
}

/**
 * The editable fields of a property, shared by "Add property" and the edit
 * dialog. Renders inside the parent's `<form [formGroup]>`.
 */
@Component({
  selector: 'app-property-fields',
  imports: [Checkbox, Field, Fieldset, ReactiveFormsModule, SelectInput, TextInput],
  // Bind to the parent's FormGroupDirective, so submit state reaches every field.
  viewProviders: [
    { provide: ControlContainer, useFactory: () => inject(ControlContainer, { skipSelf: true }) },
  ],
  host: { class: 'block space-y-8' },
  template: `
    <app-fieldset legend="About the property" contentClass="grid gap-4 sm:grid-cols-2">
      <app-field
        class="sm:col-span-2"
        label="Property name"
        hint="Shown in calendars, alerts and compliance reports."
      >
        <input appInput formControlName="name" autocomplete="off" />
      </app-field>
      <app-field label="Nickname" hint="Optional short name for dense views, e.g. “Canal 2B”.">
        <input appInput formControlName="nickname" autocomplete="off" />
      </app-field>
      <app-field label="Unit type">
        <select appSelect formControlName="unitType">
          @for (type of unitTypes; track type) {
            <option [value]="type">{{ unitTypeLabels[type] }}</option>
          }
        </select>
      </app-field>
      <app-field label="Bedrooms">
        <input
          appInput
          type="number"
          inputmode="numeric"
          formControlName="bedrooms"
          [min]="limits.bedrooms.min"
          [max]="limits.bedrooms.max"
          step="1"
        />
      </app-field>
      <app-field label="Maximum guests">
        <input
          appInput
          type="number"
          inputmode="numeric"
          formControlName="maxGuests"
          [min]="limits.maxGuests.min"
          [max]="limits.maxGuests.max"
          step="1"
        />
      </app-field>
    </app-fieldset>

    <app-fieldset
      legend="Location"
      contentClass="grid gap-4 sm:grid-cols-2"
      formGroupName="address"
    >
      <app-field class="sm:col-span-2" label="Street address">
        <input appInput formControlName="line1" autocomplete="address-line1" />
      </app-field>
      <app-field label="City">
        <input appInput formControlName="city" autocomplete="address-level2" />
      </app-field>
      <app-field label="Region or state">
        <input appInput formControlName="region" autocomplete="address-level1" />
      </app-field>
      <app-field label="Postal code">
        <input appInput formControlName="postalCode" autocomplete="postal-code" />
      </app-field>
      <app-field label="Country">
        <select appSelect formControlName="country" autocomplete="country">
          <option value="" disabled>Choose a country</option>
          @for (group of countries; track group.label) {
            <optgroup [label]="group.label">
              @for (country of group.options; track country.value) {
                <option [value]="country.value">{{ country.label }}</option>
              }
            </optgroup>
          }
        </select>
      </app-field>
    </app-fieldset>

    <app-field
      label="Time zone"
      hint="Stay dates and the night-cap year follow this time zone. New properties start with your workspace’s."
    >
      <select appSelect formControlName="timezone">
        @for (group of timeZones(); track group.label) {
          <optgroup [label]="group.label">
            @for (zone of group.options; track zone.value) {
              <option [value]="zone.value">{{ zone.label }}</option>
            }
          </optgroup>
        }
      </select>
    </app-field>

    <app-fieldset
      legend="Calendar colour"
      hint="Tells this home apart from your others in the calendar."
      contentClass="flex flex-wrap gap-2"
      [control]="form().controls.color"
    >
      @for (swatch of swatches(); track swatch.value) {
        <label
          class="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-line-control has-[:checked]:border-brand-600 has-[:checked]:ring-1 has-[:checked]:ring-brand-600"
        >
          <input type="radio" appRadio formControlName="color" [value]="swatch.value" />
          <span
            class="size-3.5 shrink-0 rounded-full"
            [style.background-color]="swatch.value"
            aria-hidden="true"
          ></span>
          {{ swatch.name }}
        </label>
      }
    </app-fieldset>
  `,
})
export class PropertyFields {
  readonly form = input.required<PropertyForm>();

  protected readonly limits = PROPERTY_LIMITS;
  protected readonly unitTypes = UNIT_TYPES;
  protected readonly unitTypeLabels = UNIT_TYPE_LABELS;
  protected readonly countries = countryGroups();

  /** Grouped by region; the property's saved zone stays selectable even if the browser lacks it. */
  protected readonly timeZones = computed(() =>
    timeZoneGroups([this.form().controls.timezone.value]),
  );

  /** The palette, plus the property's current colour when it was set outside the palette. */
  protected readonly swatches = computed<Swatch[]>(() => {
    const palette: Swatch[] = PROPERTY_COLORS.map((value) => ({
      value,
      name: PROPERTY_COLOR_NAMES[value],
    }));
    const current = this.form().controls.color.value?.toUpperCase();
    const inPalette = PROPERTY_COLORS.includes(current as PropertyColor);
    return current && !inPalette
      ? [{ value: current, name: 'Current colour' }, ...palette]
      : palette;
  });
}
