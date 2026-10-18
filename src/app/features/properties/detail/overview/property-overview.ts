import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { type Property, UNIT_TYPE_LABELS } from '@stayledger/contracts';
import { ComplianceLevelBadge } from '../../../../shared/properties/compliance-level-badge';
import { Button } from '../../../../ui/button';
import { Card } from '../../../../ui/card';
import { DialogService } from '../../../../ui/dialog';
import { CountPipe, DateTimePipe } from '../../../../ui/format/pipes';
import { HealthBadge } from '../../../../ui/health-badge';
import { ToastService } from '../../../../ui/toast';
import { countryName, timeZoneLabel } from '../../../../shared/locale/region-options';
import { formatAddress } from '../../form/property-form';
import { PropertyDetailStore } from '../property-detail-store';
import { PropertyEditDialog, type PropertyEditData } from './property-edit-dialog';

/** Overview tab: what the property is, how its calendars and stays look, and its lifecycle. */
@Component({
  selector: 'app-property-overview',
  imports: [
    Button,
    Card,
    ComplianceLevelBadge,
    CountPipe,
    DateTimePipe,
    HealthBadge,
    NgIcon,
    RouterLink,
  ],
  template: `
    @if (store.property(); as property) {
      <div class="grid gap-6 lg:grid-cols-3">
        <app-card heading="Details" class="lg:col-span-2">
          @if (store.canWrite()) {
            <button cardActions type="button" appButton size="sm" (click)="edit(property)">
              Edit details
            </button>
          }
          <dl class="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            <div class="sm:col-span-2">
              <dt class="text-caption text-ink-subtle">Address</dt>
              <dd class="mt-0.5 text-ink">{{ address() }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Time zone</dt>
              <dd class="mt-0.5 text-ink">{{ timeZone() }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Unit type</dt>
              <dd class="mt-0.5 text-ink">{{ unitTypes[property.unitType] }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Bedrooms</dt>
              <dd class="mt-0.5 text-ink tabular-nums">{{ property.bedrooms ?? 'Not set' }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Maximum guests</dt>
              <dd class="mt-0.5 text-ink tabular-nums">{{ property.maxGuests ?? 'Not set' }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Nickname</dt>
              <dd class="mt-0.5 text-ink">{{ property.nickname ?? 'None' }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-subtle">Added</dt>
              <dd class="mt-0.5 text-ink">
                {{ property.createdAt | dateTime: property.timezone }}
              </dd>
            </div>
          </dl>
        </app-card>

        <app-card heading="At a glance">
          <ul class="divide-y divide-line text-sm">
            <li class="flex items-start justify-between gap-3 pb-3">
              <div>
                <a [routerLink]="calendarsLink()" class="font-medium text-ink hover:underline"
                  >Calendars</a
                >
                <p class="text-caption text-ink-subtle">
                  {{ property.stats.connections | count }} connected
                </p>
              </div>
              @if (property.stats.syncHealth; as health) {
                <app-health-badge [health]="health" />
              }
            </li>
            <li class="flex items-start justify-between gap-3 py-3">
              <a
                [routerLink]="['/app', store.orgId(), 'reservations']"
                [queryParams]="{ propertyId: property.id }"
                class="font-medium text-ink hover:underline"
                >Upcoming stays</a
              >
              <span class="tabular-nums text-ink">{{
                property.stats.upcomingReservations | count
              }}</span>
            </li>
            <li class="flex items-start justify-between gap-3 py-3">
              <a
                [routerLink]="['/app', store.orgId(), 'alerts', 'conflicts']"
                [queryParams]="{ propertyId: property.id }"
                class="font-medium text-ink hover:underline"
                >Open conflicts</a
              >
              <span
                class="tabular-nums"
                [class.font-semibold]="property.stats.openConflicts > 0"
                [class.text-danger-700]="property.stats.openConflicts > 0"
                [class.text-ink]="property.stats.openConflicts === 0"
                >{{ property.stats.openConflicts | count }}</span
              >
            </li>
            <li class="flex items-start justify-between gap-3 pt-3">
              <a [routerLink]="complianceLink()" class="font-medium text-ink hover:underline"
                >Night cap</a
              >
              <app-compliance-level-badge [level]="property.stats.complianceLevel" />
            </li>
          </ul>
          <div cardFooter class="flex flex-wrap gap-2 border-t border-line px-5 py-3">
            <a
              appButton
              size="sm"
              [routerLink]="['/app', store.orgId(), 'calendar']"
              [queryParams]="{ property: property.id }"
            >
              <ng-icon name="lucideCalendarDays" aria-hidden="true" />
              Open in calendar
            </a>
            <a
              appButton
              size="sm"
              variant="ghost"
              [routerLink]="['/app', store.orgId(), 'reservations']"
              [queryParams]="{ propertyId: property.id }"
            >
              <ng-icon name="lucideList" aria-hidden="true" />
              Reservations
            </a>
          </div>
        </app-card>
      </div>

      @if (store.canWrite()) {
        <section class="mt-8 border-t border-line pt-6" aria-labelledby="property-lifecycle">
          <h2 id="property-lifecycle" class="text-sm font-semibold text-ink">
            {{ property.status === 'active' ? 'Archive this property' : 'Restore this property' }}
          </h2>
          <p class="mt-1 max-w-reading text-caption text-ink-subtle">
            @if (property.status === 'active') {
              For homes you no longer rent out. Calendar syncing pauses and hub links stop serving
              dates; reservations and history are kept and you can restore it later.
            } @else {
              Brings the property back into the calendar and lists. It counts towards your plan
              again, and its calendars stay paused until you resume them.
            }
          </p>
          @if (property.status === 'active') {
            <button
              type="button"
              appButton
              size="sm"
              variant="danger"
              class="mt-3"
              [loading]="store.pending() === 'archive'"
              (click)="store.archive()"
            >
              Archive property
            </button>
          } @else {
            <button
              type="button"
              appButton
              size="sm"
              class="mt-3"
              [loading]="store.pending() === 'restore'"
              (click)="store.restore()"
            >
              Restore property
            </button>
          }
        </section>
      }
    }
  `,
})
export class PropertyOverview {
  protected readonly store = inject(PropertyDetailStore);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  protected readonly unitTypes = UNIT_TYPE_LABELS;
  private readonly root = computed(() => [
    '/app',
    this.store.orgId(),
    'properties',
    this.store.propertyId(),
  ]);
  protected readonly calendarsLink = computed(() => [...this.root(), 'calendars']);
  protected readonly complianceLink = computed(() => [...this.root(), 'compliance']);
  protected readonly address = computed(() => {
    const property = this.store.property();
    return property ? formatAddress(property.address, countryName) : '';
  });
  /** "Europe/Amsterdam (GMT+2)", as in workspace settings. */
  protected readonly timeZone = computed(() => {
    const property = this.store.property();
    return property ? timeZoneLabel(property.timezone) : '';
  });

  protected edit(property: Property): void {
    const orgId = this.store.orgId();
    if (!orgId) return;
    const ref = this.dialogs.open<Property, PropertyEditData, PropertyEditDialog>(
      PropertyEditDialog,
      { data: { orgId, property }, size: 'lg' },
    );
    ref.closed.subscribe((updated) => {
      if (!updated) return;
      this.store.set(updated);
      this.toasts.success('Property saved');
    });
  }
}
