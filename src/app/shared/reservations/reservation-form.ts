import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, Injector, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  addDays,
  BLOCK_REASON_LABELS,
  BLOCK_REASONS,
  type BlockReason,
  channelName,
  GUEST_NAME_MAX_LENGTH,
  isIsoDate,
  NOTES_MAX_LENGTH,
  type Reservation,
  type ReservationKind,
} from '@stayledger/contracts';
import { firstValueFrom } from 'rxjs';
import { toApiError } from '../../core/api/api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import type { DialogService } from '../../ui/dialog';
import { DialogLayout } from '../../ui/dialog-layout';
import { Field } from '../../ui/field';
import { Fieldset } from '../../ui/fieldset';
import { Checkbox, SelectInput, TextInput } from '../../ui/form-controls';
import { formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { uniqueId } from '../../ui/id';
import { ToastService } from '../../ui/toast';
import { applyServerErrors, focusFirstInvalid } from '../../ui/validation';
import { PropertySelect } from '../properties/property-select';
import {
  CHANNEL_OPTIONS,
  editableFields,
  EXTERNAL_REF_MAX_LENGTH,
  formModeFor,
  initialFormValue,
  integerValidator,
  isoDateValidator,
  MAX_GUESTS,
  type OpenStatus,
  type ReservationFormField,
  type ReservationFormValue,
  STAY_MESSAGES,
  stayDatesValidator,
  stayNights,
  toCreateRequest,
  toFormFieldErrors,
  toUpdateRequest,
} from './reservation-form-model';
import { canReclassify, entryTitle } from './reservation-labels';

export interface ReservationFormData {
  orgId: string;
  /** Preselects the property of a new entry. */
  propertyId?: string;
  /** Edits this entry instead of creating one. */
  reservation?: Reservation;
}

/**
 * Opens the create/edit dialog for a reservation or blocked dates. Resolves
 * with the saved entry, or `null` when the dialog was dismissed. The dialog
 * confirms the save with a toast; callers only refresh their data.
 *
 * ```ts
 * const saved = await openReservationForm(this.dialogs, { orgId, propertyId });
 * if (saved) this.calendar.reload();
 * ```
 */
export function openReservationForm(
  dialogs: DialogService,
  data: ReservationFormData,
): Promise<Reservation | null> {
  const ref = dialogs.open<Reservation, ReservationFormData, ReservationFormDialog>(
    ReservationFormDialog,
    { data, size: 'md' },
  );
  return firstValueFrom(ref.closed).then((saved) => saved ?? null);
}

const BLOCK_REASON_OPTIONS = BLOCK_REASONS.map((value) => ({
  value,
  label: BLOCK_REASON_LABELS[value],
}));

/** Create/edit form for manual entries, and enrichment of imported ones. */
@Component({
  selector: 'app-reservation-form-dialog',
  imports: [
    ReactiveFormsModule,
    Button,
    Callout,
    Checkbox,
    DialogLayout,
    Field,
    Fieldset,
    PropertySelect,
    SelectInput,
    TextInput,
  ],
  templateUrl: './reservation-form.html',
})
export class ReservationFormDialog {
  private readonly data = inject<ReservationFormData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<Reservation>>(DialogRef);
  private readonly api = inject(ReservationsApi);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly reservation = this.data.reservation ?? null;
  protected readonly mode = formModeFor(this.reservation);
  protected readonly formId = uniqueId('reservation-form');
  protected readonly channelOptions = CHANNEL_OPTIONS;
  protected readonly blockReasonOptions = BLOCK_REASON_OPTIONS;
  protected readonly stayMessages = STAY_MESSAGES;
  protected readonly guestCountMessages = { integer: 'Enter a whole number of guests.' };
  protected readonly limits = {
    guestName: GUEST_NAME_MAX_LENGTH,
    externalRef: EXTERNAL_REF_MAX_LENGTH,
    notes: NOTES_MAX_LENGTH,
    guests: MAX_GUESTS,
  };

  private readonly initial = initialFormValue(this.data);
  protected readonly form = this.fb.group({
    propertyId: this.fb.control<string | null>(this.initial.propertyId, Validators.required),
    kind: this.fb.control<ReservationKind>(this.initial.kind),
    channel: this.fb.control(this.initial.channel, Validators.required),
    stay: this.fb.group(
      {
        checkIn: this.fb.control(this.initial.checkIn, [Validators.required, isoDateValidator]),
        checkOut: this.fb.control(this.initial.checkOut, [Validators.required, isoDateValidator]),
      },
      { validators: stayDatesValidator },
    ),
    status: this.fb.control<OpenStatus>(this.initial.status),
    guestName: this.fb.control(this.initial.guestName, Validators.maxLength(GUEST_NAME_MAX_LENGTH)),
    guestCount: this.fb.control<number | null>(this.initial.guestCount, [
      Validators.min(1),
      Validators.max(MAX_GUESTS),
      integerValidator,
    ]),
    externalRef: this.fb.control(
      this.initial.externalRef,
      Validators.maxLength(EXTERNAL_REF_MAX_LENGTH),
    ),
    blockReason: this.fb.control<BlockReason>(this.initial.blockReason),
    notes: this.fb.control(this.initial.notes, Validators.maxLength(NOTES_MAX_LENGTH)),
  });

  private readonly kind = toSignal(this.form.controls.kind.valueChanges, {
    initialValue: this.form.controls.kind.value,
  });
  private readonly stay = toSignal(this.form.controls.stay.valueChanges, {
    initialValue: this.form.controls.stay.getRawValue(),
  });

  protected readonly editable = computed(() =>
    editableFields(this.mode, this.kind(), this.reservation),
  );
  protected readonly isBlock = computed(() => this.kind() === 'block');
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly heading = computed(() => {
    if (this.mode === 'imported') return 'Edit imported entry';
    if (this.mode === 'manual') return this.isBlock() ? 'Edit blocked dates' : 'Edit reservation';
    return this.isBlock() ? 'Block dates' : 'New reservation';
  });
  protected readonly description =
    this.mode === 'create'
      ? 'Manual entries are included in conflict checks, night counts and your export feeds.'
      : null;
  protected readonly submitLabel = computed(() => {
    if (this.mode !== 'create') return 'Save changes';
    return this.isBlock() ? 'Add blocked dates' : 'Add reservation';
  });

  /** "3 nights · 12–15 Jul 2026" once both dates are valid, announced politely. */
  protected readonly nightsSummary = computed(() => {
    const { checkIn, checkOut } = this.stay();
    const nights = stayNights(checkIn, checkOut);
    if (nights === null || !checkIn || !checkOut) return '';
    return `${formatNights(nights)} · ${formatDateRange(checkIn, checkOut)}`;
  });
  protected readonly minCheckOut = computed(() => {
    const checkIn = this.stay().checkIn;
    return isIsoDate(checkIn) ? addDays(checkIn, 1) : null;
  });

  /** Read-only facts about an imported entry, shown above its editable fields. */
  protected readonly imported = (() => {
    const r = this.reservation;
    if (!r || this.mode !== 'imported') return null;
    const platform = r.channel ? channelName(r.channel) : 'the platform';
    return {
      title: entryTitle(r),
      range: formatDateRange(r.checkIn, r.checkOut),
      nights: formatNights(r.nights),
      platform,
      locked:
        r.source === 'demo'
          ? 'This is generated demo data, so its dates and status are fixed.'
          : `Dates and status come from the ${platform} calendar feed. Change them on ${platform}; the next sync brings the change here.`,
      reclassify: canReclassify(r),
      reclassifyHint: `${platform}’s calendar feed only shows unavailable dates, so it cannot tell bookings from closures. Your choice is kept when the calendar syncs again.`,
      classifiedByMember: r.classifiedByMember === true,
    };
  })();

  constructor() {
    this.applyEditable();
    this.form.controls.kind.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.applyEditable());
  }

  protected async save(formElement: HTMLFormElement): Promise<void> {
    if (this.saving()) return;
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(formElement, this.injector);
      return;
    }
    const value = this.snapshot();
    this.saving.set(true);
    this.ref.disableClose = true;
    try {
      const saved = await this.submit(value);
      this.toasts.success(this.successMessage(saved));
      this.ref.close(saved);
    } catch (error) {
      const apiError = toApiError(error);
      const unmatched = applyServerErrors(this.form, toFormFieldErrors(apiError.fieldErrors));
      this.formError.set(unmatched.length ? unmatched.join(' ') : apiError.message);
      focusFirstInvalid(formElement, this.injector);
    } finally {
      this.saving.set(false);
      this.ref.disableClose = false;
    }
  }

  private submit(value: ReservationFormValue): Promise<Reservation> {
    const { orgId } = this.data;
    if (this.reservation) {
      return this.api.update(orgId, this.reservation.id, toUpdateRequest(value, this.reservation));
    }
    // The required validator guarantees a property before submit.
    const propertyId = value.propertyId ?? '';
    return this.api.create(orgId, toCreateRequest({ ...value, propertyId }));
  }

  private successMessage(saved: Reservation): string {
    if (this.mode !== 'create') return 'Changes saved';
    return saved.kind === 'block' ? 'Blocked dates added' : 'Reservation added';
  }

  private snapshot(): ReservationFormValue {
    const { stay, ...rest } = this.form.getRawValue();
    return { ...rest, ...stay };
  }

  /** Enables exactly the controls that apply to the current mode and kind. */
  private applyEditable(): void {
    const fields = editableFields(this.mode, this.form.controls.kind.value, this.reservation);
    const controls = this.form.controls;
    for (const name of Object.keys(controls) as ReservationFormField[]) {
      const control = controls[name];
      if (fields.has(name)) {
        if (control.disabled) control.enable({ emitEvent: false });
      } else if (control.enabled) {
        control.disable({ emitEvent: false });
      }
    }
  }
}
