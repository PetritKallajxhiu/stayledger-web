import { computed, inject, Injectable, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import type { Property } from '@stayledger/contracts';
import { map } from 'rxjs';
import { toApiError } from '../../../core/api/api';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { DialogService } from '../../../ui/dialog';
import { ToastService } from '../../../ui/toast';

/**
 * The property behind `/properties/:propertyId` and its tabs. Provided by
 * the detail layout, so the overview, calendars and compliance tabs share
 * one request and see archive/restore and edits immediately.
 */
@Injectable()
export class PropertyDetailStore {
  private readonly api = inject(PropertiesApi);
  private readonly org = inject(OrgContext);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly orgId = this.org.orgId;
  readonly propertyId = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('propertyId'))),
    { initialValue: null },
  );

  readonly resource = resource({
    params: () => {
      const orgId = this.org.orgId();
      const propertyId = this.propertyId();
      return orgId && propertyId ? { orgId, propertyId } : undefined;
    },
    loader: ({ params }) => this.api.get(params.orgId, params.propertyId),
  });

  readonly property = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  readonly loadError = computed(() => {
    const error = this.resource.error();
    return error ? toApiError(error) : null;
  });
  readonly archived = computed(() => this.property()?.status === 'archived');
  readonly canWrite = computed(() => this.org.can('properties:write'));
  /** Which lifecycle change is in flight, so its button shows progress. */
  readonly pending = signal<'archive' | 'restore' | null>(null);

  /** Replaces the cached property after an edit made elsewhere. */
  set(property: Property): void {
    this.resource.set(property);
  }

  reload(): void {
    this.resource.reload();
  }

  async archive(): Promise<void> {
    const property = this.property();
    if (!property || this.pending()) return;
    const confirmed = await this.dialogs.confirm({
      heading: `Archive ${property.name}?`,
      message:
        'Its imported calendars pause and its hub links stop serving dates, so platforms no longer see what is booked elsewhere. It leaves the calendar and lists and stops counting towards your plan. Reservations and sync history are kept, and you can restore it at any time.',
      confirmLabel: 'Archive property',
      tone: 'danger',
    });
    if (!confirmed) return;
    await this.transition('archive', property);
  }

  async restore(): Promise<void> {
    const property = this.property();
    if (!property || this.pending()) return;
    await this.transition('restore', property);
  }

  private async transition(action: 'archive' | 'restore', property: Property): Promise<void> {
    const orgId = this.org.requireOrgId();
    this.pending.set(action);
    try {
      const updated =
        action === 'archive'
          ? await this.api.archive(orgId, property.id)
          : await this.api.restore(orgId, property.id);
      this.set(updated);
      // Archived properties do not count towards the plan; refresh the usage shown elsewhere.
      this.org.reload().catch(() => undefined);
      if (action === 'archive') {
        this.toasts.success(`${updated.name} archived`, {
          message: 'Calendar syncing is paused and its history is kept.',
        });
      } else {
        this.toasts.success(`${updated.name} restored`, {
          message: 'Its imported calendars stay paused until you resume them on the Calendars tab.',
        });
      }
    } catch (error) {
      const apiError = toApiError(error);
      this.toasts.error(
        action === 'archive' ? 'Could not archive the property' : 'Could not restore the property',
        { message: apiError.message },
      );
    } finally {
      this.pending.set(null);
    }
  }
}
