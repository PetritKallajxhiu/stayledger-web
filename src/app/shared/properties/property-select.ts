import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  type ControlValueAccessor,
  FormControl,
  NgControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { PropertiesApi } from '../../core/data/properties-api';
import { OrgContext } from '../../core/org/org-context';
import { hasRequiredValidator } from '../../ui/field-control';
import { SelectInput } from '../../ui/form-controls';
import { loadAllProperties } from './property-directory';

/**
 * Native select of the workspace's properties, as a form control whose
 * value is a property id or `null`. Use it inside `<app-field>` (the label,
 * hint, required marker and errors of the bound control are wired to the
 * native select), or give it an `ariaLabel` when it stands alone.
 *
 * ```html
 * <app-field label="Property">
 *   <app-property-select formControlName="propertyId" [allowEmpty]="false" />
 * </app-field>
 * <app-field label="Property">
 *   <app-property-select [formControl]="filter" emptyLabel="All properties" />
 * </app-field>
 * ```
 */
@Component({
  selector: 'app-property-select',
  imports: [ReactiveFormsModule, SelectInput],
  host: { class: 'block min-w-0 grow' },
  template: `
    <select
      appSelect
      [formControl]="inner"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-busy]="properties.isLoading() ? 'true' : null"
      (blur)="onTouched()"
    >
      @if (allowEmpty()) {
        <option [ngValue]="null">{{ emptyLabel() }}</option>
      } @else if (value() === null) {
        <option [ngValue]="null" disabled>Choose a property</option>
      }
      @if (properties.isLoading() && !options().length) {
        <option disabled>Loading properties…</option>
      } @else if (properties.error()) {
        <option disabled>Properties could not be loaded</option>
      }
      @for (property of active(); track property.id) {
        <option [ngValue]="property.id">{{ property.name }}</option>
      }
      @if (archived().length) {
        <optgroup label="Archived">
          @for (property of archived(); track property.id) {
            <option [ngValue]="property.id">{{ property.name }}</option>
          }
        </optgroup>
      }
    </select>
  `,
})
export class PropertySelect implements ControlValueAccessor {
  private readonly api = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private readonly destroyRef = inject(DestroyRef);

  /** Offer an empty choice (`null`), e.g. "All properties" in filters. */
  readonly allowEmpty = input(true, { transform: booleanAttribute });
  readonly emptyLabel = input('All properties');
  readonly includeArchived = input(false, { transform: booleanAttribute });
  /** Accessible name when the select is not inside an `<app-field>`. */
  readonly ariaLabel = input<string | null>(null);

  /** Drives the native select; mirrors the bound control's errors and touched state. */
  protected readonly inner = new FormControl<string | null>(null);
  protected readonly value = signal<string | null>(null);
  protected onTouched: () => void = () => undefined;
  private onChange: (value: string | null) => void = () => undefined;

  protected readonly properties = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId, includeArchived: this.includeArchived() } : undefined;
    },
    loader: ({ params }) =>
      loadAllProperties(this.api, params.orgId, { includeArchived: params.includeArchived }),
  });
  protected readonly options = computed(() =>
    this.properties.hasValue() ? this.properties.value() : [],
  );
  protected readonly active = computed(() => this.options().filter((p) => p.status === 'active'));
  protected readonly archived = computed(() =>
    this.options().filter((p) => p.status === 'archived'),
  );

  constructor() {
    // Providing NG_VALUE_ACCESSOR instead would make the bound control unreachable here.
    if (this.ngControl) this.ngControl.valueAccessor = this;
    this.inner.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.value.set(value);
      this.onChange(value);
    });
    // The bound control is resolved during the first change detection.
    afterNextRender(() => {
      const outer = this.ngControl?.control;
      if (outer) this.mirror(outer);
    });
  }

  writeValue(value: unknown): void {
    const id = typeof value === 'string' && value ? value : null;
    this.value.set(id);
    this.inner.setValue(id, { emitEvent: false });
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    if (disabled) this.inner.disable({ emitEvent: false });
    else this.inner.enable({ emitEvent: false });
  }

  /** Lets the surrounding <app-field> show the bound control's required marker and errors. */
  private mirror(outer: AbstractControl): void {
    if (hasRequiredValidator(outer)) this.inner.addValidators(Validators.required);
    const sync = () => {
      this.inner.setErrors(outer.errors);
      if (outer.touched) this.inner.markAsTouched();
      else this.inner.markAsUntouched();
    };
    sync();
    outer.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(sync);
  }
}
