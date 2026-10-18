import { booleanAttribute, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md';

/**
 * Styles a native `<button>` or `<a>`.
 *
 * ```html
 * <button type="submit" appButton variant="primary" [loading]="saving()">Save</button>
 * <a appButton variant="secondary" routerLink="../new">Add property</a>
 * ```
 *
 * `loading` keeps the label in place (no width jump), draws a spinner, sets
 * `aria-busy` and swallows clicks, so a form cannot be submitted twice.
 */
@Directive({
  selector: 'button[appButton], a[appButton]',
  host: {
    class: 'ui-btn',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-loading]': 'loading() ? "" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });

  constructor() {
    // Capture-phase listener on the element itself runs before any (click)
    // handler bound in templates, so a loading button never triggers twice.
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const blockWhileLoading = (event: Event) => {
      if (!this.loading()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    element.addEventListener('click', blockWhileLoading, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      element.removeEventListener('click', blockWhileLoading, { capture: true }),
    );
  }
}

/**
 * Square, icon-only button. The accessible name is required and is the
 * directive's value, so it can never be forgotten:
 *
 * ```html
 * <button type="button" appIconButton="Close dialog" variant="ghost">
 *   <ng-icon name="lucideX" aria-hidden="true" />
 * </button>
 * ```
 */
@Directive({
  selector: 'button[appIconButton], a[appIconButton]',
  hostDirectives: [{ directive: Button, inputs: ['variant', 'size', 'loading'] }],
  host: {
    'data-icon-only': '',
    '[attr.aria-label]': 'label()',
  },
})
export class IconButton {
  readonly label = input.required<string>({ alias: 'appIconButton' });
}
