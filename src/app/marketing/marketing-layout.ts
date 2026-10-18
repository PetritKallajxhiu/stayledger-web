import { ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { focusQuietly, navigationFocusTarget, splitUrl } from './page-focus';
import { Seo } from './seo';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/** Space kept between the sticky header and an anchor target. */
const ANCHOR_GAP = 8;

/**
 * Public site layout: header, page, footer on warm paper at a 16px base
 * size. In the browser it keeps anchor targets clear of the sticky header
 * and moves focus to the new content after in-site navigation.
 */
@Component({
  selector: 'app-marketing-layout',
  imports: [RouterOutlet, SiteFooter, SiteHeader],
  host: { class: 'flex min-h-dvh flex-col bg-paper text-base' },
  template: `
    <a class="ui-skip-link" href="#main" (click)="skipToMain($event)">Skip to content</a>
    <app-site-header />
    <main #main id="main" tabindex="-1" class="flex-1 outline-none">
      <router-outlet />
    </main>
    <app-site-footer />
  `,
})
export class MarketingLayout {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly header = viewChild.required(SiteHeader, { read: ElementRef });

  constructor() {
    const seo = inject(Seo);
    inject(DestroyRef).onDestroy(() => seo.reset());

    const router = inject(Router);
    const scroller = inject(ViewportScroller);
    const injector = inject(Injector);

    // Angular's anchor scrolling ignores scroll-margin, so offset it by the sticky header.
    afterNextRender(() => {
      const header: HTMLElement = this.header().nativeElement;
      scroller.setOffset(() => [0, header.offsetHeight + ANCHOR_GAP]);
    });

    // Leave focus alone on the first page load; move it on later navigations.
    let skipNext = !router.navigated;
    let lastPath: string | null = null;
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        const { path, fragment } = splitUrl(event.urlAfterRedirects);
        const pathChanged = path !== lastPath;
        lastPath = path;
        if (skipNext) {
          skipNext = false;
          return;
        }
        afterNextRender(
          {
            write: () => {
              const target = navigationFocusTarget(
                this.main().nativeElement,
                fragment,
                pathChanged,
              );
              if (target) focusQuietly(target);
            },
          },
          { injector },
        );
      });
  }

  /** In-page anchors would navigate to "/#main" because of <base href>; move focus instead. */
  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
