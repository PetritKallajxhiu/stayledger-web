import type { DialogRef } from '@angular/cdk/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { filter } from 'rxjs';
import { OrgContext } from '../core/org/org-context';
import { IconButton } from '../ui/button';
import { DialogService } from '../ui/dialog';
import { Wordmark } from '../ui/wordmark';
import { DemoBanner } from './demo-banner';
import { Sidebar } from './sidebar';

/** Matches Tailwind's `lg` breakpoint, where the sidebar becomes permanent. */
const DESKTOP_QUERY = '(min-width: 64rem)';

/** Path without query string or fragment: filters and pagination must not move focus. */
function pathOf(url: string): string {
  return url.split(/[?#]/, 1)[0] ?? url;
}

/**
 * Layout for /app/:orgId/**: permanent sidebar on desktop, top bar with a
 * navigation drawer below 1024px, demo-data notice and the <main>
 * landmark. After an in-app navigation to a new page, focus moves to the
 * page's h1 (or <main>) so keyboard and screen-reader users start at the
 * new content, unless focus is still on something inside the page (a tab
 * link, a filter), which keeps its place. Toasts are mounted app-wide (see
 * `provideToaster()`).
 */
@Component({
  selector: 'app-shell',
  imports: [DemoBanner, IconButton, NgIcon, RouterLink, RouterOutlet, Sidebar, Wordmark],
  templateUrl: './app-shell.html',
})
export class AppShell {
  private readonly dialogs = inject(DialogService);
  private readonly injector = inject(Injector);
  private readonly org = inject(OrgContext);
  private readonly router = inject(Router);

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private drawerRef: DialogRef<unknown, Sidebar> | null = null;
  protected readonly drawerOpen = signal(false);
  protected readonly dashboardLink = computed(() => `/app/${this.org.orgId() ?? ''}/dashboard`);

  constructor() {
    let lastPath = pathOf(this.router.url);
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.drawerRef?.close();
        const path = pathOf(event.urlAfterRedirects);
        if (path === lastPath) return;
        lastPath = path;
        afterNextRender({ write: () => this.focusPage() }, { injector: this.injector });
      });
    inject(BreakpointObserver)
      .observe(DESKTOP_QUERY)
      .pipe(takeUntilDestroyed())
      .subscribe((state) => {
        if (state.matches) this.drawerRef?.close();
      });
  }

  protected openDrawer(): void {
    if (this.drawerRef) return;
    // Focus goes back to the menu button on Esc or backdrop; on navigation, focusPage() wins.
    this.drawerRef = this.dialogs.openDrawer<unknown, unknown, Sidebar>(Sidebar, {
      ariaLabel: 'Navigation',
    });
    this.drawerOpen.set(true);
    this.drawerRef.closed.subscribe(() => {
      this.drawerRef = null;
      this.drawerOpen.set(false);
    });
  }

  /** In-page anchors would reload the app because of <base href>, so move focus directly. */
  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  /** Starts the new page at its h1 (announced as the page name), or at <main>. */
  private focusPage(): void {
    const main = this.main().nativeElement;
    const active = main.ownerDocument.activeElement;
    if (active && active !== main && main.contains(active)) return;
    const heading = main.querySelector<HTMLElement>('h1');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.classList.add('outline-none');
      heading.focus({ preventScroll: true });
    } else {
      main.focus({ preventScroll: true });
    }
  }
}
