import { Component, computed, inject, input } from '@angular/core';
import {
  ControlContainer,
  type NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  type CreateOrganizationRequest,
  ORGANIZATION_NAME_MAX_LENGTH,
} from '@stayledger/contracts';
import { Field } from '../../ui/field';
import { SelectInput, TextInput } from '../../ui/form-controls';
import { countryGroups, timeZoneGroups } from '../../shared/locale/region-options';

/** Typed form for a workspace's name, country and time zone (same rules as the API). */
export function workspaceForm(fb: NonNullableFormBuilder, initial: CreateOrganizationRequest) {
  return fb.group({
    name: [
      initial.name,
      [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(ORGANIZATION_NAME_MAX_LENGTH),
      ],
    ],
    country: [initial.country, [Validators.required, Validators.pattern(/^[A-Z]{2}$/)]],
    timezone: [initial.timezone, [Validators.required]],
  });
}

export type WorkspaceForm = ReturnType<typeof workspaceForm>;

/**
 * The name, country and time-zone fields, placed inside a parent
 * `<form [formGroup]>` built with {@link workspaceForm}. Used when creating
 * a workspace and in workspace settings.
 */
@Component({
  selector: 'app-workspace-fields',
  imports: [Field, ReactiveFormsModule, SelectInput, TextInput],
  // Bind formControlName to the parent form's group.
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
  host: { class: 'grid gap-4' },
  template: `
    <app-field
      label="Workspace name"
      hint="Usually your business or brand name. Only your team sees it."
      [messages]="{ pattern: 'Enter a name for the workspace.' }"
    >
      <input appInput formControlName="name" autocomplete="organization" />
    </app-field>

    <div class="grid gap-4 sm:grid-cols-2">
      <app-field label="Country" hint="Where most of your homes are.">
        <select appSelect formControlName="country">
          <option value="" disabled>Choose a country</option>
          @for (group of countries; track group.label) {
            <optgroup [label]="group.label">
              @for (option of group.options; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </optgroup>
          }
        </select>
      </app-field>

      <app-field label="Time zone" hint="For dashboards, and the default for new properties.">
        <select appSelect formControlName="timezone">
          @for (group of zones(); track group.label) {
            <optgroup [label]="group.label">
              @for (option of group.options; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </optgroup>
          }
        </select>
      </app-field>
    </div>
  `,
})
export class WorkspaceFields {
  /** Zones that must be selectable even if the browser does not list them (e.g. a saved value). */
  readonly includeZones = input<readonly string[]>([]);

  protected readonly countries = countryGroups();
  protected readonly zones = computed(() => timeZoneGroups(this.includeZones()));
}
