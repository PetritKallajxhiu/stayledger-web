import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OrgContext } from '../../core/org/org-context';
import { PageHeader } from '../../ui/page-header';
import { TabNav, type TabLink } from '../../ui/tab-nav';

/** Alerts area: alerts, detected conflicts and the activity log. */
@Component({
  selector: 'app-alerts-layout',
  imports: [PageHeader, RouterOutlet, TabNav],
  template: `
    <app-page-header
      heading="Alerts"
      description="What needs your attention: double bookings, failing calendars and night caps. Alerts resolve by themselves once the cause is gone."
    />
    <app-tab-nav label="Alerts sections" [tabs]="tabs()" />
    <router-outlet />
  `,
})
export class AlertsLayout {
  private readonly org = inject(OrgContext);

  protected readonly tabs = computed<TabLink[]>(() => {
    const base = ['/app', this.org.orgId(), 'alerts'];
    return [
      { label: 'Alerts', link: base, exact: true },
      { label: 'Conflicts', link: [...base, 'conflicts'] },
      { label: 'Activity', link: [...base, 'activity'] },
    ];
  });
}
