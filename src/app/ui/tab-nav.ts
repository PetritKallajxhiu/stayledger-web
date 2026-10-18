import { Component, input } from '@angular/core';
import { type IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';

export interface TabLink {
  label: string;
  /** Router commands or URL, relative to the page that renders the tabs. */
  link: string | readonly unknown[];
  /** Match the path exactly (use for the index tab). Query params never affect the match. */
  exact?: boolean;
}

/**
 * Tabs are sections of one page: their pages keep filters in query params, so
 * only the path decides which tab is active (`{ exact: true }` would also
 * require the query params to match and drop the index tab's state once a
 * filter is set).
 */
const EXACT_PATH: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};
const PATH_PREFIX: IsActiveMatchOptions = { ...EXACT_PATH, paths: 'subset' };

/**
 * Tabs that are links to child routes (settings sections, property detail
 * views). The active tab carries aria-current="page".
 *
 * ```html
 * <app-tab-nav label="Settings sections" [tabs]="[{ label: 'Workspace', link: 'workspace' }, { label: 'Team', link: 'team' }]" />
 * ```
 */
@Component({
  selector: 'app-tab-nav',
  imports: [RouterLink, RouterLinkActive],
  host: { class: 'mb-6 block border-b border-line' },
  template: `
    <nav [attr.aria-label]="label()">
      <ul class="-mb-px flex gap-6 overflow-x-auto">
        @for (tab of tabs(); track tab.label) {
          <li class="shrink-0">
            <a
              [routerLink]="tab.link"
              routerLinkActive
              [routerLinkActiveOptions]="tab.exact ? exactPath : pathPrefix"
              ariaCurrentWhenActive="page"
              class="block border-b-2 border-transparent pt-1 pb-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink aria-[current=page]:border-brand-600 aria-[current=page]:text-ink"
              >{{ tab.label }}</a
            >
          </li>
        }
      </ul>
    </nav>
  `,
})
export class TabNav {
  readonly label = input.required<string>();
  readonly tabs = input.required<readonly TabLink[]>();

  protected readonly exactPath = EXACT_PATH;
  protected readonly pathPrefix = PATH_PREFIX;
}
