import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Badge } from '../../../ui/badge';
import { Button } from '../../../ui/button';
import { Callout } from '../../../ui/callout';
import { EmptyState } from '../../../ui/empty-state';
import { PageHeader } from '../../../ui/page-header';
import { Skeleton } from '../../../ui/skeleton';
import { TabNav, type TabLink } from '../../../ui/tab-nav';
import { countryName } from '../../../shared/locale/region-options';
import { formatAddress } from '../form/property-form';
import { PropertyDetailStore } from './property-detail-store';

/** Layout of one property: header, archived notice and the Overview / Calendars / Compliance tabs. */
@Component({
  selector: 'app-property-detail',
  imports: [
    Badge,
    Button,
    Callout,
    EmptyState,
    PageHeader,
    RouterLink,
    RouterOutlet,
    Skeleton,
    TabNav,
  ],
  providers: [PropertyDetailStore],
  template: `
    @if (store.property(); as property) {
      <app-page-header
        [heading]="property.name"
        [description]="address()"
        [breadcrumbs]="[{ label: 'Properties', link: base() }]"
      >
        <span class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-1.5 text-caption text-ink-muted">
            <span
              class="size-2.5 rounded-full"
              [style.background-color]="property.color"
              aria-hidden="true"
            ></span>
            @if (property.nickname) {
              {{ property.nickname }}
            }
          </span>
          @if (property.isDemo) {
            <app-badge tone="info">Demo</app-badge>
          }
          <app-badge [tone]="property.status === 'active' ? 'success' : 'neutral'" dot>
            {{ property.status === 'active' ? 'Active' : 'Archived' }}
          </app-badge>
        </span>
      </app-page-header>

      @if (store.archived()) {
        <app-callout tone="warning" heading="This property is archived" class="mb-6">
          Its calendars are paused and its hub links are switched off. Reservations and history are
          kept.
          @if (store.canWrite()) {
            <div calloutActions>
              <button
                type="button"
                appButton
                size="sm"
                [loading]="store.pending() === 'restore'"
                (click)="store.restore()"
              >
                Restore property
              </button>
            </div>
          }
        </app-callout>
      }

      <app-tab-nav label="Property sections" [tabs]="tabs()" />
      <router-outlet />
    } @else if (store.loadError(); as error) {
      @if (error.status === 404) {
        <app-empty-state
          icon="lucideHouse"
          heading="Property not found"
          description="It may have been removed together with the demo data, or the link is incomplete."
        >
          <a appButton variant="primary" [routerLink]="base()">Back to properties</a>
        </app-empty-state>
      } @else {
        <app-callout tone="danger" heading="The property could not be loaded" role="alert">
          {{ error.message }}
          <div calloutActions>
            <button type="button" appButton size="sm" (click)="store.reload()">Try again</button>
          </div>
        </app-callout>
      }
    } @else {
      <div aria-busy="true" class="space-y-6">
        <span class="sr-only">Loading property</span>
        <div class="space-y-2">
          <app-skeleton class="h-3 w-20" />
          <app-skeleton class="h-6 w-64" />
          <app-skeleton class="h-4 w-80 max-w-full" />
        </div>
        <div class="flex gap-6 border-b border-line pb-2.5">
          <app-skeleton class="h-4 w-16" />
          <app-skeleton class="h-4 w-20" />
          <app-skeleton class="h-4 w-24" />
        </div>
        <app-skeleton class="h-48 w-full rounded-card" />
      </div>
    }
  `,
})
export class PropertyDetail {
  protected readonly store = inject(PropertyDetailStore);

  protected readonly base = computed(() => ['/app', this.store.orgId(), 'properties']);
  protected readonly address = computed(() => {
    const property = this.store.property();
    return property ? formatAddress(property.address, countryName) : null;
  });
  protected readonly tabs = computed<TabLink[]>(() => {
    const root = [...this.base(), this.store.propertyId()];
    return [
      { label: 'Overview', link: root, exact: true },
      { label: 'Calendars', link: [...root, 'calendars'] },
      { label: 'Compliance', link: [...root, 'compliance'] },
    ];
  });
}
