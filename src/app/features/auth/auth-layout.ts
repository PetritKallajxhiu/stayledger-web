import {
  afterNextRender,
  Component,
  type ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { filter } from 'rxjs';
import { focusQuietly, navigationFocusTarget, splitUrl } from '../../marketing/page-focus';
import { Wordmark } from '../../ui/wordmark';

/**
 * Frame for sign-in, sign-up, password and invitation pages: one centred
 * card on warm paper, the wordmark linking home and a short reassurance
 * about what we do (and never) ask for. After an in-app navigation focus
 * moves to the new page's heading, as on the public site.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [NgIcon, RouterLink, RouterOutlet, Wordmark],
  host: { class: 'flex min-h-dvh flex-col bg-paper' },
  template: `
    <a class="ui-skip-link" href="#main" (click)="skipToMain($event)">Skip to content</a>
    <header class="px-4 sm:px-6">
      <div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4">
        <a routerLink="/" class="rounded-control" aria-label="Stayledger home"><app-wordmark /></a>
        <a routerLink="/" class="ui-link text-sm">Back to the website</a>
      </div>
    </header>

    <main
      #main
      id="main"
      tabindex="-1"
      class="flex flex-1 flex-col items-center px-4 pt-4 pb-16 outline-none sm:pt-10"
    >
      <div class="w-full max-w-md">
        <div class="ui-card px-5 py-7 shadow-sm sm:px-8 sm:py-8">
          <router-outlet />
        </div>
        <p
          class="mx-auto mt-6 flex max-w-sm items-start justify-center gap-2 text-center text-caption text-ink-subtle"
        >
          <ng-icon name="lucideLock" class="mt-0.5 shrink-0" aria-hidden="true" />
          <span
            >Stayledger only reads calendar links. We never ask for your Airbnb, Booking.com or Vrbo
            password.</span
          >
        </p>
      </div>
    </main>

    <footer class="px-4 pb-6 text-center text-caption text-ink-subtle">
      <nav aria-label="Site">
        <ul class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <li><a routerLink="/pricing" class="hover:text-ink hover:underline">Pricing</a></li>
          <li><a routerLink="/security" class="hover:text-ink hover:underline">Security</a></li>
          <li>
            <a routerLink="/integrations" class="hover:text-ink hover:underline">Integrations</a>
          </li>
        </ul>
      </nav>
    </footer>
  `,
})
export class AuthLayout {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    const router = inject(Router);
    const injector = inject(Injector);
    // Leave focus alone on the first page load; move it on later navigations.
    let skipNext = !router.navigated;
    let lastPath: string | null = null;
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        const { path } = splitUrl(event.urlAfterRedirects);
        const pathChanged = path !== lastPath;
        lastPath = path;
        if (skipNext) {
          skipNext = false;
          return;
        }
        afterNextRender(
          {
            write: () => {
              const target = navigationFocusTarget(this.main().nativeElement, null, pathChanged);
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
