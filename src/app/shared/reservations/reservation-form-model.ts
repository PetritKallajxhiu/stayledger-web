import type { ValidatorFn } from '@angular/forms';
import {
  type BlockReason,
  type BookingChannel,
  CHANNEL_CATALOG,
  type CreateReservationRequest,
  DIRECT_CHANNEL,
  diffDays,
  type FieldError,
  isIsoDate,
  type IsoDate,
  MAX_STAY_NIGHTS,
  type Reservation,
  type ReservationKind,
  type UpdateReservationRequest,
} from '@stayledger/contracts';
import { canReclassify, isImported } from './reservation-labels';

/** Mirrors the API's limit on booking references (not exported by contracts). */
export const EXTERNAL_REF_MAX_LENGTH = 80;
/** Mirrors the API's upper bound on the number of guests (not exported by contracts). */
export const MAX_GUESTS = 100;

export type OpenStatus = 'confirmed' | 'tentative';

/**
 * - `create`: a new manual entry.
 * - `manual`: editing a manual entry; everything except the property can change.
 * - `imported`: editing an imported or demo entry; only guest details, notes and,
 *   for date-only platforms, the booking/closure classification can change.
 */
export type ReservationFormMode = 'create' | 'manual' | 'imported';

export type ReservationFormField =
  | 'propertyId'
  | 'kind'
  | 'channel'
  | 'stay'
  | 'status'
  | 'guestName'
  | 'guestCount'
  | 'externalRef'
  | 'blockReason'
  | 'notes';

/** Flat snapshot of the form (`getRawValue()` with the stay dates lifted out). */
export interface ReservationFormValue {
  propertyId: string | null;
  kind: ReservationKind;
  channel: BookingChannel;
  checkIn: string;
  checkOut: string;
  status: OpenStatus;
  guestName: string;
  guestCount: number | null;
  externalRef: string;
  blockReason: BlockReason;
  notes: string;
}

export interface ChannelOption {
  value: BookingChannel;
  label: string;
}

/** Direct first, then every platform in catalog order. */
export const CHANNEL_OPTIONS: readonly ChannelOption[] = [
  { value: DIRECT_CHANNEL.key, label: DIRECT_CHANNEL.name },
  ...Object.values(CHANNEL_CATALOG).map((channel) => ({ value: channel.key, label: channel.name })),
];

export function formModeFor(reservation: Reservation | null | undefined): ReservationFormMode {
  if (!reservation) return 'create';
  return isImported(reservation) ? 'imported' : 'manual';
}

/**
 * Which controls can be edited for a mode and kind. Everything else is
 * disabled, so it is neither validated nor sent:
 * - reservations carry a channel, status, guest details and a reference;
 * - blocks carry a reason instead;
 * - imported entries only take enrichment fields, plus the kind on
 *   date-only platforms; cancelled entries keep their status.
 */
export function editableFields(
  mode: ReservationFormMode,
  kind: ReservationKind,
  reservation: Reservation | null = null,
): ReadonlySet<ReservationFormField> {
  const fields = new Set<ReservationFormField>(['notes']);
  if (mode === 'imported') {
    if (reservation && canReclassify(reservation)) fields.add('kind');
    if (kind === 'reservation') {
      fields.add('guestName');
      fields.add('guestCount');
    }
    return fields;
  }
  if (mode === 'create') fields.add('propertyId');
  fields.add('kind');
  fields.add('stay');
  if (kind === 'reservation') {
    for (const field of ['channel', 'guestName', 'guestCount', 'externalRef'] as const)
      fields.add(field);
    if (reservation?.status !== 'cancelled') fields.add('status');
  } else {
    fields.add('blockReason');
  }
  return fields;
}

/** Nights between two form dates, or `null` while either is missing or the order is wrong. */
export function stayNights(checkIn: unknown, checkOut: unknown): number | null {
  if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) return null;
  const nights = diffDays(checkIn, checkOut);
  return nights >= 1 ? nights : null;
}

/** `YYYY-MM-DD` (what native date inputs produce); empty values are left to `required`. */
export const isoDateValidator: ValidatorFn = (control) =>
  !control.value || isIsoDate(control.value) ? null : { isoDate: true };

/** Whole numbers only; empty values are allowed. */
export const integerValidator: ValidatorFn = (control) =>
  control.value === null || control.value === '' || Number.isInteger(control.value)
    ? null
    : { integer: true };

/**
 * Group validator for `{ checkIn, checkOut }`, mirroring the API:
 * `dateOrder` when check-out is not after check-in, `maxNights` above
 * {@link MAX_STAY_NIGHTS}.
 */
export const stayDatesValidator: ValidatorFn = (group) => {
  const { checkIn, checkOut } = group.value as { checkIn?: unknown; checkOut?: unknown };
  if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) return null;
  const nights = diffDays(checkIn, checkOut);
  if (nights < 1) return { dateOrder: true };
  if (nights > MAX_STAY_NIGHTS) return { maxNights: { max: MAX_STAY_NIGHTS, actual: nights } };
  return null;
};

export const STAY_MESSAGES = {
  dateOrder: 'Check-out must be after check-in.',
  maxNights: `A stay can be at most ${MAX_STAY_NIGHTS} nights.`,
} as const;

export function initialFormValue(data: {
  propertyId?: string;
  reservation?: Reservation | null;
}): ReservationFormValue {
  const r = data.reservation;
  return {
    propertyId: r?.propertyId ?? data.propertyId ?? null,
    kind: r?.kind ?? 'reservation',
    channel: r?.channel ?? DIRECT_CHANNEL.key,
    checkIn: r?.checkIn ?? '',
    checkOut: r?.checkOut ?? '',
    status: r?.status === 'tentative' ? 'tentative' : 'confirmed',
    guestName: r?.guestName ?? '',
    guestCount: r?.guestCount ?? null,
    externalRef: r?.externalRef ?? '',
    blockReason: r?.blockReason ?? 'owner_stay',
    notes: r?.notes ?? '',
  };
}

function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function toCreateRequest(
  value: ReservationFormValue & { propertyId: string },
): CreateReservationRequest {
  const base = {
    propertyId: value.propertyId,
    kind: value.kind,
    checkIn: value.checkIn as IsoDate,
    checkOut: value.checkOut as IsoDate,
    notes: blankToNull(value.notes),
  };
  if (value.kind === 'block') return { ...base, blockReason: value.blockReason };
  return {
    ...base,
    channel: value.channel,
    status: value.status,
    guestName: blankToNull(value.guestName),
    guestCount: value.guestCount,
    externalRef: blankToNull(value.externalRef),
  };
}

/** Only the fields the member may change for this entry; the kind only when it changed. */
export function toUpdateRequest(
  value: ReservationFormValue,
  reservation: Reservation,
): UpdateReservationRequest {
  const fields = editableFields(formModeFor(reservation), value.kind, reservation);
  const request: UpdateReservationRequest = {};
  if (fields.has('kind') && value.kind !== reservation.kind) request.kind = value.kind;
  if (fields.has('channel')) request.channel = value.channel;
  if (fields.has('stay')) {
    request.checkIn = value.checkIn;
    request.checkOut = value.checkOut;
  }
  if (fields.has('status')) request.status = value.status;
  if (fields.has('guestName')) request.guestName = blankToNull(value.guestName);
  if (fields.has('guestCount')) request.guestCount = value.guestCount;
  if (fields.has('externalRef')) request.externalRef = blankToNull(value.externalRef);
  if (fields.has('blockReason')) request.blockReason = value.blockReason;
  if (fields.has('notes')) request.notes = blankToNull(value.notes);
  return request;
}

const FIELD_PATHS: Readonly<Record<string, string>> = {
  checkIn: 'stay.checkIn',
  checkOut: 'stay.checkOut',
};

/** API field names → form control paths (the stay dates live in a nested group). */
export function toFormFieldErrors(errors: readonly FieldError[]): FieldError[] {
  return errors.map((error) => ({ ...error, field: FIELD_PATHS[error.field] ?? error.field }));
}
