import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Wordmark } from '../ui/wordmark';
import { SITE_LINKS } from './site-header';

/** Public site footer (the `contentinfo` landmark): product and account links and an honest disclaimer. */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, Wordmark],
  host: { role: 'contentinfo', class: 'block border-t border-line bg-paper' },
  template: `
    <div
      class="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8"
    >
      <div>
        <a routerLink="/" class="inline-block rounded-control" aria-label="Stayledger home"
          ><app-wordmark
        /></a>
        <p class="mt-3 max-w-xs text-sm text-ink-muted">
          The calendar, sync-health and night-cap ledger for hosts who list the same homes on
          several platforms.
        </p>
      </div>
      <nav aria-label="Product">
        <h2 class="ui-eyebrow">Product</h2>
        <ul class="mt-3 space-y-2 text-sm">
          @for (item of links; track item.label) {
            <li>
              <a
                [routerLink]="item.link"
                [fragment]="item.fragment"
                class="text-ink-muted hover:text-ink"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>
      <nav aria-label="Account">
        <h2 class="ui-eyebrow">Account</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li><a routerLink="/signin" class="text-ink-muted hover:text-ink">Sign in</a></li>
          <li><a routerLink="/signup" class="text-ink-muted hover:text-ink">Start free</a></li>
        </ul>
      </nav>
    </div>
    <div class="border-t border-line">
      <div
        class="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-caption text-ink-subtle sm:px-6 md:flex-row md:justify-between lg:px-8"
      >
        <p>© {{ year }} Stayledger</p>
        <p class="max-w-xl md:text-right">
          Stayledger connects through calendar links and is not affiliated with Airbnb, Booking.com,
          Vrbo or the other platforms named on this site.
        </p>
      </div>
    </div>
  `,
})
export class SiteFooter {
  protected readonly links = SITE_LINKS;
  protected readonly year = new Date().getFullYear();
}
