import { Component, computed, effect, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
} from '@angular/forms';
import type {
  BookingChannel,
  ReservationKind,
  ReservationSource,
  ReservationStatus,
} from '@stayledger/contracts';
import { debounceTime, distinctUntilChanged, filter, map, merge } from 'rxjs';
import { PropertySelect } from '../../shared/properties/property-select';
import { CHANNEL_OPTIONS } from '../../shared/reservations/reservation-form-model';
import { Button } from '../../ui/button';
import { Field } from '../../ui/field';
import { SelectInput, TextInput } from '../../ui/form-controls';
import { uniqueId } from '../../ui/id';
import {
  hasActiveFilters,
  type ReservationFilters,
  SEARCH_MAX_LENGTH,
} from './reservation-filters';

const STATUS_OPTIONS: readonly { value: ReservationStatus; label: string }[] = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'tentative', label: 'Tentative' },
  { value: 'cancelled', label: 'Cancelled' },
];
const KIND_OPTIONS: readonly { value: ReservationKind; label: string }[] = [
  { value: 'reservation', label: 'Reservations' },
  { value: 'block', label: 'Blocked dates' },
];
const SOURCE_OPTIONS: readonly { value: ReservationSource; label: string }[] = [
  { value: 'ical', label: 'Imported' },
  { value: 'manual', label: 'Manual' },
  { value: 'demo', label: 'Demo' },
];

const SEARCH_DEBOUNCE_MS = 300;

/** `to` must come after the sibling `from` date. */
function afterFromValidator(control: AbstractControl): ValidationErrors | null {
  const from: unknown = control.parent?.get('from')?.value;
  const to: unknown = control.value;
  return typeof from === 'string' && typeof to === 'string' && from && to && to <= from
    ? { dateOrder: true }
    : null;
}

function emptyToNull<T extends string>(value: T | ''): T | null {
  return value === '' ? null : value;
}

/**
 * Filters for the reservation list. Each change is emitted as a patch for
 * the URL; the search is debounced. On phones the secondary filters fold
 * behind "More filters".
 */
@Component({
  selector: 'app-reservation-filters-bar',
  imports: [Button, Field, PropertySelect, ReactiveFormsModule, SelectInput, TextInput],
  host: { class: 'block' },
  template: `
    <form
      [formGroup]="form"
      role="search"
      aria-label="Filter reservations"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      (submit)="$event.preventDefault()"
    >
      <app-field label="Search">
        <input
          appInput
          type="search"
          formControlName="search"
          placeholder="Guest, reference or notes"
          autocomplete="off"
          [attr.maxlength]="searchMaxLength"
        />
      </app-field>
      <app-field label="Property">
        <app-property-select formControlName="propertyId" includeArchived />
      </app-field>
      <div [id]="moreId" [class]="expanded() ? 'contents' : 'hidden sm:contents'">
        <app-field label="Status">
          <select appSelect formControlName="status">
            <option value="">All statuses</option>
            @for (option of statusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </app-field>
        <app-field label="Type">
          <select appSelect formControlName="kind">
            <option value="">Reservations and blocks</option>
            @for (option of kindOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </app-field>
        <app-field label="Source">
          <select appSelect formControlName="source">
            <option value="">All sources</option>
            @for (option of sourceOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </app-field>
        <app-field label="Platform">
          <select appSelect formControlName="channel">
            <option value="">All platforms</option>
            @for (option of channelOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </app-field>
        <app-field label="Stays from">
          <input appInput type="date" formControlName="from" />
        </app-field>
        <app-field
          label="Until"
          [messages]="{ dateOrder: 'The end date must be after the start date.' }"
        >
          <input appInput type="date" formControlName="to" />
        </app-field>
      </div>
    </form>
    <div class="mt-3 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1">
      <button
        type="button"
        appButton
        variant="link"
        size="sm"
        class="sm:hidden"
        [attr.aria-expanded]="expanded()"
        [attr.aria-controls]="moreId"
        (click)="expanded.set(!expanded())"
      >
        {{ expanded() ? 'Fewer filters' : 'More filters' }}
      </button>
      @if (active()) {
        <button type="button" appButton variant="link" size="sm" (click)="cleared.emit()">
          Clear filters
        </button>
      }
    </div>
  `,
})
export class ReservationFiltersBar {
  readonly filters = input.required<ReservationFilters>();
  readonly changed = output<Partial<ReservationFilters>>();
  readonly cleared = output<void>();

  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly kindOptions = KIND_OPTIONS;
  protected readonly sourceOptions = SOURCE_OPTIONS;
  protected readonly channelOptions = CHANNEL_OPTIONS;
  protected readonly searchMaxLength = SEARCH_MAX_LENGTH;
  protected readonly moreId = uniqueId('reservation-filters-more');
  protected readonly expanded = signal(false);
  protected readonly active = computed(() => hasActiveFilters(this.filters()));

  /** Set while the end date is revalidated with events (so its field updates) but unchanged. */
  private revalidating = false;

  protected readonly form = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    propertyId: new FormControl<string | null>(null),
    status: new FormControl<ReservationStatus | ''>('', { nonNullable: true }),
    kind: new FormControl<ReservationKind | ''>('', { nonNullable: true }),
    source: new FormControl<ReservationSource | ''>('', { nonNullable: true }),
    channel: new FormControl<BookingChannel | ''>('', { nonNullable: true }),
    from: new FormControl('', { nonNullable: true }),
    to: new FormControl('', { nonNullable: true, validators: afterFromValidator }),
  });

  constructor() {
    const c = this.form.controls;
    // URL → controls, without echoing the change back.
    effect(() => {
      const f = this.filters();
      if (c.search.value.trim() !== f.search) c.search.setValue(f.search, { emitEvent: false });
      c.propertyId.setValue(f.propertyId, { emitEvent: false });
      c.status.setValue(f.status ?? '', { emitEvent: false });
      c.kind.setValue(f.kind ?? '', { emitEvent: false });
      c.source.setValue(f.source ?? '', { emitEvent: false });
      c.channel.setValue(f.channel ?? '', { emitEvent: false });
      c.from.setValue(f.from ?? '', { emitEvent: false });
      c.to.setValue(f.to ?? '', { emitEvent: false });
      this.revalidateTo();
    });

    // Controls → URL.
    merge(
      c.search.valueChanges.pipe(
        map((value) => value.trim()),
        debounceTime(SEARCH_DEBOUNCE_MS),
        distinctUntilChanged(),
        map((search) => ({ search })),
      ),
      c.propertyId.valueChanges.pipe(map((propertyId) => ({ propertyId }))),
      c.status.valueChanges.pipe(map((value) => ({ status: emptyToNull(value) }))),
      c.kind.valueChanges.pipe(map((value) => ({ kind: emptyToNull(value) }))),
      c.source.valueChanges.pipe(map((value) => ({ source: emptyToNull(value) }))),
      c.channel.valueChanges.pipe(map((value) => ({ channel: emptyToNull(value) }))),
      c.from.valueChanges.pipe(map((value) => ({ from: value || null }))),
      c.to.valueChanges.pipe(
        filter(() => !this.revalidating),
        map((value) => ({ to: value || null })),
      ),
    )
      .pipe(takeUntilDestroyed())
      .subscribe((patch) => this.changed.emit(patch));

    // A new start date can make the end date valid or invalid.
    c.from.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (c.to.value) c.to.markAsTouched();
      this.revalidateTo();
    });
  }

  private revalidateTo(): void {
    this.revalidating = true;
    this.form.controls.to.updateValueAndValidity();
    this.revalidating = false;
  }
}
