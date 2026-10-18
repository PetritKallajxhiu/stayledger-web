import { isPlatformBrowser } from '@angular/common';
import {
  APP_BOOTSTRAP_LISTENER,
  ApplicationRef,
  Component,
  createComponent,
  DOCUMENT,
  EnvironmentInjector,
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { IconButton } from './button';
import type { AppIcon } from './icons';
import { ToastService, type ToastTone } from './toast';

const ICONS: Readonly<Record<ToastTone, AppIcon>> = {
  success: 'lucideCircleCheck',
  error: 'lucideOctagonAlert',
  info: 'lucideInfo',
};

/**
 * Visual outlet for ToastService. Screen readers hear toasts through the
 * CDK LiveAnnouncer (see ToastService), so this list is a plain labelled
 * region and is never re-announced. Countdowns pause while the pointer or
 * keyboard focus is inside. Mounted once by `provideToaster()`.
 */
@Component({
  selector: 'app-toaster',
  imports: [IconButton, NgIcon],
  host: {
    class:
      'pointer-events-none fixed inset-x-4 bottom-4 z-[1100] flex justify-end sm:inset-x-auto sm:right-6 sm:bottom-6',
  },
  template: `
    @if (toasts.toasts().length) {
      <section
        aria-label="Notifications"
        class="pointer-events-auto w-full sm:w-96"
        (mouseenter)="hovered = true; sync()"
        (mouseleave)="hovered = false; sync()"
        (focusin)="focused = true; sync()"
        (focusout)="onFocusOut($event)"
      >
        <ol class="flex flex-col gap-2">
          @for (toast of toasts.toasts(); track toast.id) {
            <li
              class="toast flex items-start gap-3 rounded-card border border-line bg-surface p-3.5 pr-2.5 shadow-lg"
            >
              <ng-icon
                [name]="icons[toast.tone]"
                size="1.125rem"
                class="mt-px shrink-0"
                [class.text-success-600]="toast.tone === 'success'"
                [class.text-danger-600]="toast.tone === 'error'"
                [class.text-info-600]="toast.tone === 'info'"
                aria-hidden="true"
              />
              <div class="min-w-0 flex-1 text-sm">
                <p class="font-medium text-ink">
                  @if (toast.tone === 'error') {
                    <span class="sr-only">Error: </span>
                  }
                  {{ toast.title }}
                </p>
                @if (toast.message) {
                  <p class="mt-0.5 text-ink-muted">{{ toast.message }}</p>
                }
              </div>
              <button
                type="button"
                appIconButton="Dismiss notification"
                variant="ghost"
                size="sm"
                (click)="dismiss(toast.id)"
              >
                <ng-icon name="lucideX" aria-hidden="true" />
              </button>
            </li>
          }
        </ol>
      </section>
    }
  `,
  styles: `
    .toast {
      animation: toast-in var(--duration-base) var(--ease-standard);
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
  `,
})
export class Toaster {
  protected readonly toasts = inject(ToastService);
  protected readonly icons = ICONS;
  protected hovered = false;
  protected focused = false;

  protected dismiss(id: number): void {
    this.toasts.dismiss(id);
    // The list disappears with its last toast, so mouseleave/focusout never fire.
    if (!this.toasts.toasts().length) {
      this.hovered = false;
      this.focused = false;
      this.sync();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const list = event.currentTarget as HTMLElement;
    this.focused = list.contains(event.relatedTarget as Node | null);
    this.sync();
  }

  protected sync(): void {
    if (this.hovered || this.focused) this.toasts.pause();
    else this.toasts.resume();
  }
}

/**
 * Mounts one <app-toaster> at the end of <body>, outside <app-root>, once
 * the app has bootstrapped in the browser. Toasts then work on every route
 * (marketing, sign-in, onboarding, the app) and are never hidden behind a
 * route change. Nothing is rendered during prerendering.
 */
export function provideToaster(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: APP_BOOTSTRAP_LISTENER,
      multi: true,
      useFactory: () => {
        const injector = inject(EnvironmentInjector);
        const browser = isPlatformBrowser(inject(PLATFORM_ID));
        return () => {
          if (browser) mountToaster(injector);
        };
      },
    },
  ]);
}

const mountedApps = new WeakSet<ApplicationRef>();

/** Creates the toaster once per application and attaches it to change detection. */
export function mountToaster(injector: EnvironmentInjector): void {
  const appRef = injector.get(ApplicationRef);
  if (mountedApps.has(appRef)) return;
  mountedApps.add(appRef);
  const ref = createComponent(Toaster, { environmentInjector: injector });
  appRef.attachView(ref.hostView);
  injector.get(DOCUMENT).body.appendChild(ref.location.nativeElement);
  appRef.onDestroy(() => {
    ref.destroy();
    ref.location.nativeElement.remove();
  });
}
