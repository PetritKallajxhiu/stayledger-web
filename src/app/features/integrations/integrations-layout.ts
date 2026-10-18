import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OrgContext } from '../../core/org/org-context';
import { PageHeader } from '../../ui/page-header';
import { TabNav, type TabLink } from '../../ui/tab-nav';

/** Integrations area: calendar health across properties, sync history and available providers. */
@Component({
  selector: 'app-integrations-layout',
  imports: [PageHeader, RouterOutlet, TabNav],
  template: `
    <app-page-header
      heading="Integrations"
      description="Stayledger connects to platforms through their calendar links. Check every link’s health, see each sync, and what else is possible."
    />
    <app-tab-nav label="Integrations sections" [tabs]="tabs()" />
    <router-outlet />
  `,
})
export class IntegrationsLayout {
  private readonly org = inject(OrgContext);

  protected readonly tabs = computed<TabLink[]>(() => {
    const base = ['/app', this.org.orgId(), 'integrations'];
    return [
      { label: 'Calendars', link: base, exact: true },
      { label: 'Sync history', link: [...base, 'history'] },
      { label: 'Providers', link: [...base, 'providers'] },
    ];
  });
}
