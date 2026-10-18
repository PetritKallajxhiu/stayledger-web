import { Component, type ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { filter } from 'rxjs';
import { Button, IconButton } from '../ui/button';
import { Wordmark } from '../ui/wordmark';

interface SiteLink {
  label: string;
  link: string;
  fragment?: string;
}

export const SITE_LINKS: readonly SiteLink[] = [
  { label: 'Product', link: '/', fragment: 'features' },
  { label: 'How it works', link: '/', fragment: 'how' },
  { label: 'Integrations', link: '/integrations' },
  { label: 'Pricing', link: '/pricing' },
  { label: 'Security', link: '/security' },
];

/**
 * Public site header (the `banner` landmark). Never reads the session, so
 * it renders identically at build time (prerendering) and in the browser.
 * Below `md` the links fold into a disclosure menu: the toggle keeps one
 * name ("Menu") and reports its state through `aria-expanded`; Esc closes
 * the menu and returns focus to the toggle.
 */
@Component({
  selector: 'app-site-header',
  imports: [Button, IconButton, NgIcon, RouterLink, RouterLinkActive, Wordmark],
  host: {
    role: 'banner',
    class: 'sticky top-0 z-40 block border-b border-line/80 bg-paper',
    '(document:keydown.escape)': 'closeOnEscape()',
  },
  template: `
    <div class="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6 lg:px-8">
      <a routerLink="/" class="rounded-control" aria-label="Stayledger home"><app-wordmark /></a>

      <nav aria-label="Primary" class="hidden flex-1 md:block">
        <ul class="flex items-center gap-1">
          @for (item of links; track item.label) {
            <li>
              <a
                [routerLink]="item.link"
                [fragment]="item.fragment"
                routerLinkActive
                [routerLinkActiveOptions]="{ exact: true }"
                [ariaCurrentWhenActive]="item.fragment ? false : 'page'"
                class="rounded-control px-3 py-2 text-sm text-ink-muted transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:font-medium"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>

      <div class="ml-auto hidden items-center gap-2 md:flex">
        <a appButton variant="ghost" routerLink="/signin">Sign in</a>
        <a appButton variant="primary" routerLink="/signup">Start free</a>
      </div>

      <button
        #toggle
        type="button"
        class="ml-auto md:hidden"
        appIconButton="Menu"
        variant="ghost"
        aria-controls="site-menu"
        [attr.aria-expanded]="open()"
        (click)="open.set(!open())"
      >
        <ng-icon [name]="open() ? 'lucideX' : 'lucideMenu'" size="1.25rem" aria-hidden="true" />
      </button>
    </div>

    <div #menu id="site-menu" class="border-t border-line bg-paper md:hidden" [hidden]="!open()">
      <nav aria-label="Primary" class="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <ul class="flex flex-col">
          @for (item of links; track item.label) {
            <li>
              <a
                [routerLink]="item.link"
                [fragment]="item.fragment"
                class="block rounded-control px-2 py-2.5 text-base text-ink hover:bg-surface-sunken"
                (click)="open.set(false)"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
        <div class="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-4">
          <a appButton routerLink="/signin">Sign in</a>
          <a appButton variant="primary" routerLink="/signup">Start free</a>
        </div>
      </nav>
    </div>
  `,
})
export class SiteHeader {
  protected readonly links = SITE_LINKS;
  protected readonly open = signal(false);
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.open.set(false));
  }

  protected closeOnEscape(): void {
    if (!this.open()) return;
    const menu = this.menu().nativeElement;
    const focusWasInside = menu.contains(menu.ownerDocument.activeElement);
    this.open.set(false);
    if (focusWasInside) this.toggle().nativeElement.focus();
  }
}
