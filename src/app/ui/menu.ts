import {
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuTrigger as AriaMenuTrigger,
} from '@angular/aria/menu';
import { CdkConnectedOverlay, type ConnectedPosition } from '@angular/cdk/overlay';
import { booleanAttribute, Component, computed, input, output, viewChild } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import type { ButtonSize, ButtonVariant } from './button';
import type { AppIcon } from './icons';

export interface MenuAction {
  /** Emitted through `(selected)` when the item is chosen. */
  id: string;
  label: string;
  icon?: AppIcon;
  /** Secondary line, e.g. a role or a plan. */
  description?: string;
  tone?: 'danger';
  disabled?: boolean;
  /** Marks the current choice (e.g. the active workspace) with a check. */
  current?: boolean;
  separatorBefore?: boolean;
}

const BELOW_START: ConnectedPosition = {
  originX: 'start',
  originY: 'bottom',
  overlayX: 'start',
  overlayY: 'top',
  offsetY: 4,
};
const ABOVE_START: ConnectedPosition = {
  originX: 'start',
  originY: 'top',
  overlayX: 'start',
  overlayY: 'bottom',
  offsetY: -4,
};
const BELOW_END: ConnectedPosition = {
  originX: 'end',
  originY: 'bottom',
  overlayX: 'end',
  overlayY: 'top',
  offsetY: 4,
};
const ABOVE_END: ConnectedPosition = {
  originX: 'end',
  originY: 'top',
  overlayX: 'end',
  overlayY: 'bottom',
  offsetY: -4,
};

/**
 * Dropdown menu of actions (row actions, user menu, workspace switcher),
 * built on @angular/aria Menu for keyboard support (arrows, Home/End,
 * typeahead, Esc returns focus to the trigger) and the CDK overlay for
 * positioning. The projected content is the trigger's content.
 *
 * ```html
 * <app-menu label="Actions for Canal 2B" variant="ghost" iconOnly [items]="rowActions" (selected)="onAction($event)">
 *   <ng-icon name="lucideEllipsis" aria-hidden="true" />
 * </app-menu>
 * ```
 */
@Component({
  selector: 'app-menu',
  imports: [AriaMenu, AriaMenuItem, AriaMenuTrigger, CdkConnectedOverlay, NgIcon],
  host: { class: 'inline-flex' },
  template: `
    <button
      #origin
      #trigger="ngMenuTrigger"
      ngMenuTrigger
      type="button"
      [menu]="panel()"
      [class]="triggerClass()"
      [class.ui-btn]="variant() !== 'bare'"
      [attr.data-variant]="variant()"
      [attr.data-size]="size()"
      [attr.data-icon-only]="iconOnly() ? '' : null"
      [attr.aria-label]="iconOnly() ? label() : null"
    >
      <ng-content />
    </button>
    <ng-template
      [cdkConnectedOverlay]="{ origin, usePopover: 'inline' }"
      [cdkConnectedOverlayOpen]="trigger.expanded()"
      [cdkConnectedOverlayPositions]="positions()"
      (detach)="trigger.close()"
    >
      <div class="ui-menu">
        @if (heading(); as title) {
          <div class="border-b border-line px-2.5 pt-1.5 pb-2.5 mb-1">
            <p class="truncate text-sm font-medium text-ink">{{ title }}</p>
            @if (description(); as text) {
              <p class="truncate text-caption text-ink-subtle">{{ text }}</p>
            }
          </div>
        }
        <div
          ngMenu
          #panel="ngMenu"
          [attr.aria-label]="label()"
          class="outline-none"
          (itemSelected)="choose($event)"
        >
          @for (item of items(); track item.id) {
            @if (item.separatorBefore) {
              <div role="separator" class="mx-1 my-1 h-px bg-line"></div>
            }
            <div
              ngMenuItem
              class="ui-menu-item"
              [value]="item.id"
              [disabled]="item.disabled ?? false"
              [attr.data-tone]="item.tone ?? null"
            >
              @if (item.icon) {
                <ng-icon [name]="item.icon" aria-hidden="true" />
              }
              <span class="min-w-0 flex-1">
                <span class="block truncate">{{ item.label }}</span>
                @if (item.description) {
                  <span class="block truncate text-caption text-ink-subtle">{{
                    item.description
                  }}</span>
                }
              </span>
              @if (item.current) {
                <ng-icon name="lucideCheck" class="text-brand-600" aria-hidden="true" />
                <span class="sr-only">(current)</span>
              }
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class Menu {
  /** Accessible name of the menu; also the trigger's name when `iconOnly`. */
  readonly label = input.required<string>();
  readonly items = input.required<readonly MenuAction[]>();
  /** Optional header inside the panel (e.g. the signed-in user's name and email). */
  readonly heading = input<string | null>(null);
  readonly description = input<string | null>(null);
  /** Trigger look; `bare` leaves styling to `triggerClass`. */
  readonly variant = input<ButtonVariant | 'bare'>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly iconOnly = input(false, { transform: booleanAttribute });
  readonly triggerClass = input('');
  readonly align = input<'start' | 'end'>('start');
  readonly selected = output<string>();

  protected readonly panel = viewChild<AriaMenu<string>>('panel');
  protected readonly positions = computed(() =>
    this.align() === 'end' ? [BELOW_END, ABOVE_END] : [BELOW_START, ABOVE_START],
  );

  protected choose(id: string | undefined): void {
    if (id !== undefined) this.selected.emit(id);
  }
}
