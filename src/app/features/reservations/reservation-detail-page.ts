import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import type { Reservation, ReservationKind } from '@stayledger/contracts';
import { toApiError } from '../../core/api/api';
import { PropertiesApi } from '../../core/data/properties-api';
import { ReservationsApi } from '../../core/data/reservations-api';
import { OrgContext } from '../../core/org/org-context';
import { openReservationForm } from '../../shared/reservations/reservation-form';
import { entryName, entryTitle, isImported } from '../../shared/reservations/reservation-labels';
import { SourceBadge } from '../../shared/reservations/source-badge';
import { Button } from '../../ui/button';
import { Callout } from '../../ui/callout';
import { Card } from '../../ui/card';
import { DialogService } from '../../ui/dialog';
import { EmptyState } from '../../ui/empty-state';
import { formatDateRange } from '../../ui/format/dates';
import { formatNights } from '../../ui/format/numbers';
import { Menu, type MenuAction } from '../../ui/menu';
import { type Breadcrumb, PageHeader } from '../../ui/page-header';
import { Skeleton } from '../../ui/skeleton';
import { ToastService } from '../../ui/toast';
import { ReservationConflictsCard } from './reservation-conflicts-card';
import {
  ReservationGuestCard,
  ReservationStayCard,
  ReservationTimelineCard,
} from './reservation-detail-cards';
import { ReservationSourceCard } from './reservation-source-card';

type Busy = 'cancel' | 'delete' | 'reclassify' | null;

const BREADCRUMBS: readonly Breadcrumb[] = [{ label: 'Reservations', link: '..' }];

/** One reservation or block: its stay, source, guest details, conflicts and history. */
@Component({
  selector: 'app-reservation-detail-page',
  imports: [
    Button,
    Callout,
    Card,
    EmptyState,
    Menu,
    NgIcon,
    PageHeader,
    ReservationConflictsCard,
    ReservationGuestCard,
    ReservationSourceCard,
    ReservationStayCard,
    ReservationTimelineCard,
    RouterLink,
    Skeleton,
    SourceBadge,
  ],
  templateUrl: './reservation-detail-page.html',
})
export class ReservationDetailPage {
  private readonly org = inject(OrgContext);
  private readonly api = inject(ReservationsApi);
  private readonly propertiesApi = inject(PropertiesApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  /** Route parameter, bound by the router. */
  readonly reservationId = input.required<string>();

  protected readonly breadcrumbs = BREADCRUMBS;
  protected readonly orgId = computed(() => this.org.orgId() ?? '');
  protected readonly canWrite = computed(() => this.org.can('reservations:write'));
  protected readonly busy = signal<Busy>(null);

  protected readonly reservation = resource({
    params: () => {
      const orgId = this.org.orgId();
      return orgId ? { orgId, id: this.reservationId() } : undefined;
    },
    loader: ({ params }) => this.api.get(params.orgId, params.id),
  });
  protected readonly entry = computed(() =>
    this.reservation.hasValue() ? this.reservation.value() : null,
  );
  /** A string, so reloading the reservation does not refetch its property. */
  private readonly propertyId = computed(() => this.entry()?.propertyId ?? null);
  private readonly property = resource({
    params: () => {
      const orgId = this.org.orgId();
      const id = this.propertyId();
      return orgId && id ? { orgId, id } : undefined;
    },
    loader: ({ params }) => this.propertiesApi.get(params.orgId, params.id),
  });

  protected readonly propertyName = computed(() =>
    this.property.hasValue() ? this.property.value().name : null,
  );
  protected readonly timeZone = computed(() =>
    this.property.hasValue()
      ? this.property.value().timezone
      : (this.org.organization()?.timezone ?? undefined),
  );
  protected readonly notFound = computed(() => {
    const error = this.reservation.error();
    if (!error) return false;
    const status = toApiError(error).status;
    return status === 404 || status === 400;
  });
  protected readonly errorMessage = computed(() => {
    const error = this.reservation.error();
    return error ? toApiError(error).message : null;
  });

  protected readonly heading = computed(() => {
    const r = this.entry();
    if (!r) return 'Reservation';
    const range = formatDateRange(r.checkIn, r.checkOut);
    const property = this.propertyName();
    return property ? `${range} at ${property}` : range;
  });
  protected readonly description = computed(() => {
    const r = this.entry();
    if (!r) return null;
    const name = entryName(r);
    const title = entryTitle(r);
    return [name === title ? null : name, title, formatNights(r.nights)]
      .filter(Boolean)
      .join(' · ');
  });

  protected readonly imported = computed(() => {
    const r = this.entry();
    return r ? isImported(r) : false;
  });
  protected readonly menuItems = computed<MenuAction[]>(() => {
    const r = this.entry();
    if (!r || isImported(r)) return [];
    return [
      {
        id: 'cancel',
        label: r.kind === 'block' ? 'Cancel block' : 'Cancel reservation',
        icon: 'lucideBan',
        description: r.status === 'cancelled' ? 'Already cancelled' : 'Keeps it in your records',
        disabled: r.status === 'cancelled',
      },
      {
        id: 'delete',
        label: 'Delete entry',
        icon: 'lucideCalendarX',
        description: 'For entries created by mistake',
        tone: 'danger',
        separatorBefore: true,
      },
    ];
  });

  protected async edit(reservation: Reservation): Promise<void> {
    const saved = await openReservationForm(this.dialogs, {
      orgId: this.org.requireOrgId(),
      reservation,
    });
    if (saved) this.reservation.reload();
  }

  protected onMenu(action: string, reservation: Reservation): void {
    if (action === 'cancel') void this.cancel(reservation);
    if (action === 'delete') void this.remove(reservation);
  }

  protected async reclassify(reservation: Reservation, kind: ReservationKind): Promise<void> {
    this.busy.set('reclassify');
    try {
      await this.api.update(this.org.requireOrgId(), reservation.id, { kind });
      this.toasts.success(kind === 'block' ? 'Marked as a closure' : 'Marked as a booking', {
        message: 'Night counts and conflict checks now use this classification.',
      });
      this.reservation.reload();
    } catch (error) {
      this.toasts.error('Could not change the classification', {
        message: toApiError(error).message,
      });
    } finally {
      this.busy.set(null);
    }
  }

  private async cancel(reservation: Reservation): Promise<void> {
    const block = reservation.kind === 'block';
    const confirmed = await this.dialogs.confirm({
      heading: block ? 'Cancel this block?' : 'Cancel this reservation?',
      message: block
        ? 'The nights become available again in conflict checks and your export feeds. The block stays in your records as cancelled.'
        : 'The stay stays in your records as cancelled, but no longer counts in conflict checks, night caps or your export feeds. This cannot be undone.',
      confirmLabel: block ? 'Cancel block' : 'Cancel reservation',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('cancel');
    try {
      await this.api.cancel(this.org.requireOrgId(), reservation.id);
      this.toasts.success(block ? 'Block cancelled' : 'Reservation cancelled');
      this.reservation.reload();
    } catch (error) {
      this.toasts.error('Could not cancel', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }

  private async remove(reservation: Reservation): Promise<void> {
    const confirmed = await this.dialogs.confirm({
      heading: 'Delete this entry?',
      message:
        'Deleting is for entries created by mistake: it is removed everywhere, including night counts and export feeds, and cannot be restored. To record a stay that was called off, cancel it instead.',
      confirmLabel: 'Delete entry',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('delete');
    try {
      const orgId = this.org.requireOrgId();
      await this.api.remove(orgId, reservation.id);
      this.toasts.success('Entry deleted');
      await this.router.navigate(['/app', orgId, 'reservations']);
    } catch (error) {
      this.toasts.error('Could not delete the entry', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }
}
