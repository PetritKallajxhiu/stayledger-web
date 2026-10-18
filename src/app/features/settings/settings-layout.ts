import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeader } from '../../ui/page-header';
import { type TabLink, TabNav } from '../../ui/tab-nav';

const TABS: readonly TabLink[] = [
  { label: 'Workspace', link: 'organization' },
  { label: 'Team', link: 'members' },
  { label: 'Account', link: 'account' },
];

/** `/app/:orgId/settings`: the page heading and section tabs around each settings page. */
@Component({
  selector: 'app-settings-layout',
  imports: [PageHeader, RouterOutlet, TabNav],
  template: `
    <app-page-header
      heading="Settings"
      description="Your workspace details, your team and your own account."
    />
    <app-tab-nav label="Settings sections" [tabs]="tabs" />
    <router-outlet />
  `,
})
export class SettingsLayout {
  protected readonly tabs = TABS;
}
