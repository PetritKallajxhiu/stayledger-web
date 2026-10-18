import { Component, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '../ui/button';
import { Seo } from './seo';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/** App-wide fallback route (`**`), styled like the public site. */
@Component({
  selector: 'app-not-found',
  imports: [Button, RouterLink, SiteFooter, SiteHeader],
  host: { class: 'flex min-h-dvh flex-col bg-paper text-base' },
  template: `
    <app-site-header />
    <main id="main" class="flex flex-1 items-center">
      <div class="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 lg:px-8">
        <p class="ui-eyebrow">Error 404</p>
        <h1 class="ui-display mt-4 max-w-2xl text-5xl text-ink sm:text-6xl">
          This page is not in the ledger.
        </h1>
        <p class="mt-5 max-w-xl text-lg text-ink-muted">
          The link may be old or mistyped. Head back to the homepage, or open the app if you were
          signing in.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a appButton variant="primary" routerLink="/">Go to the homepage</a>
          <a appButton routerLink="/app">Open the app</a>
        </div>
      </div>
    </main>
    <app-site-footer />
  `,
})
export class NotFound {
  constructor() {
    const seo = inject(Seo);
    seo.apply({
      title: 'Page not found · Stayledger',
      description: 'This page does not exist. Go to the Stayledger homepage or open the app.',
    });
    inject(DestroyRef).onDestroy(() => seo.reset());
  }
}
