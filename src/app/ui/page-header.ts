import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';

export interface Breadcrumb {
  label: string;
  /** Router commands or URL, resolved relative to the page. */
  link: string | readonly unknown[];
}

/**
 * The top of every product page: the page's only <h1>, an optional
 * description and breadcrumbs, and an actions slot for primary buttons. The
 * h1 is programmatically focusable: the app shell moves focus to it after
 * navigation.
 *
 * ```html
 * <app-page-header heading="Properties" description="Homes you rent out and their calendars.">
 *   <a appButton variant="primary" routerLink="new">Add property</a>
 * </app-page-header>
 * ```
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, NgIcon],
  host: { class: 'mb-6 block' },
  template: `
    @if (breadcrumbs().length) {
      <nav aria-label="Breadcrumb" class="mb-2">
        <ol class="flex flex-wrap items-center gap-1 text-caption text-ink-subtle">
          @for (crumb of breadcrumbs(); track crumb.label) {
            <li class="flex items-center gap-1">
              <a [routerLink]="crumb.link" class="rounded-sm hover:text-ink hover:underline">{{
                crumb.label
              }}</a>
              <ng-icon name="lucideChevronRight" aria-hidden="true" />
            </li>
          }
        </ol>
      </nav>
    }
    <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div class="min-w-0">
        <h1
          tabindex="-1"
          class="text-xl font-semibold tracking-tight text-ink text-balance outline-none"
          [textContent]="heading()"
        ></h1>
        @if (description(); as text) {
          <p class="mt-1 max-w-reading text-sm text-ink-muted">{{ text }}</p>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2"><ng-content /></div>
    </div>
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
  readonly breadcrumbs = input<readonly Breadcrumb[]>([]);
}
