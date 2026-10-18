import { afterNextRender, Component, computed, inject, input, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrgContext } from '../../../../core/org/org-context';
import { PropertyDetailStore } from '../property-detail-store';
import { ExportFeedsSection } from './export-feeds-section';
import { ImportedCalendarsSection } from './imported-calendars-section';

/**
 * Calendars tab: the calendars this property imports from each platform and
 * the hub links it publishes back to them. `?connect=1` opens the connect
 * flow once (used right after adding a property).
 */
@Component({
  selector: 'app-property-calendars',
  imports: [ExportFeedsSection, ImportedCalendarsSection],
  template: `
    @if (store.property(); as property) {
      <div class="space-y-10">
        <p class="max-w-reading text-sm text-ink-muted">
          Calendar sync works through iCal links in both directions. Each platform reads the hub
          link on its own schedule (Airbnb about every 3 hours), so a booking can still slip in
          before every platform has caught up. We alert you as soon as we see an overlap.
        </p>
        <app-imported-calendars-section
          [orgId]="store.orgId() ?? ''"
          [property]="property"
          [canWrite]="canWriteChannels()"
          [canSync]="canSync()"
          [archived]="store.archived()"
        />
        <app-export-feeds-section
          [orgId]="store.orgId() ?? ''"
          [property]="property"
          [canWrite]="canWriteChannels()"
          [archived]="store.archived()"
        />
      </div>
    }
  `,
})
export class PropertyCalendars {
  protected readonly store = inject(PropertyDetailStore);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Query param: `1` opens the connect flow. */
  readonly connect = input<string>();

  private readonly imported = viewChild(ImportedCalendarsSection);
  protected readonly canWriteChannels = computed(() => this.org.can('channels:write'));
  protected readonly canSync = computed(() => this.org.can('channels:sync'));

  constructor() {
    afterNextRender(() => {
      if (this.connect() !== '1') return;
      // Drop the flag first, so reloading or going back does not reopen the dialog.
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { connect: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      const section = this.imported();
      if (section && this.canWriteChannels() && !this.store.archived()) void section.connect();
    });
  }
}
