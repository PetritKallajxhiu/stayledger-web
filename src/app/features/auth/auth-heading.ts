import { afterNextRender, Component, input, type Injector } from '@angular/core';
import { focusQuietly } from '../../marketing/page-focus';

/** Mirrors the API's token lifetimes, for copy only. */
export const VERIFY_LINK_LIFETIME = '24 hours';
export const RESET_LINK_LIFETIME = '1 hour';

export const RATE_LIMITED_MESSAGE =
  'You have tried this several times in a short while. Wait a minute, then try again.';

/**
 * After a page swaps one state for another (form → "Check your inbox"), the
 * focused button disappears; move focus to the new heading so keyboard and
 * screen-reader users start at the new content.
 */
export function focusHeadingAfterRender(host: HTMLElement, injector: Injector): void {
  afterNextRender(
    {
      write: () => {
        const heading = host.querySelector<HTMLElement>('h1');
        if (heading) focusQuietly(heading);
      },
    },
    { injector },
  );
}

/** The page's h1 inside the auth card, with an optional lead paragraph. */
@Component({
  selector: 'app-auth-heading',
  host: { class: 'mb-6 block' },
  template: `
    <h1
      tabindex="-1"
      class="text-xl font-semibold tracking-tight text-balance text-ink outline-none"
    >
      {{ heading() }}
    </h1>
    @if (description(); as text) {
      <p class="mt-1.5 text-sm text-pretty text-ink-muted">{{ text }}</p>
    }
  `,
})
export class AuthHeading {
  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
}
