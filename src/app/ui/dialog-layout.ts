import { DialogRef } from '@angular/cdk/dialog';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  InjectionToken,
  input,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { IconButton } from './button';
import { uniqueId } from './id';

/** Id of the dialog's heading; DialogService provides it and labels the dialog with it. */
export const DIALOG_TITLE_ID = new InjectionToken<string>('DIALOG_TITLE_ID');

/**
 * Id that describes the dialog (`aria-describedby`). DialogLayout puts it on
 * its `description`; dialogs whose explanation lives in the body (such as
 * the confirm dialog's message) put it on that element instead.
 */
export const DIALOG_DESCRIPTION_ID = new InjectionToken<string>('DIALOG_DESCRIPTION_ID');

/**
 * Standard dialog chrome: heading (the dialog's accessible name), optional
 * description (its accessible description), body, and a `[dialogFooter]`
 * slot for actions (secondary first, primary last). The close button sits
 * last in focus order so the first field or action receives focus when the
 * dialog opens.
 *
 * ```html
 * <app-dialog-layout heading="Add calendar connection" description="Paste the platform's export link.">
 *   <form ...>...</form>
 *   <div dialogFooter>
 *     <button type="button" appButton (click)="ref.close()">Cancel</button>
 *     <button type="submit" form="connection-form" appButton variant="primary">Add connection</button>
 *   </div>
 * </app-dialog-layout>
 * ```
 */
@Component({
  selector: 'app-dialog-layout',
  imports: [IconButton, NgIcon],
  host: { class: 'relative block' },
  template: `
    <header class="px-6 pt-5" [class.pr-14]="closable()">
      <h2 [id]="titleId" class="text-base font-semibold text-ink text-balance">{{ heading() }}</h2>
      @if (description(); as text) {
        <p [id]="descriptionId" class="mt-1 text-sm text-ink-muted">{{ text }}</p>
      }
    </header>
    <div class="px-6 py-4 text-sm text-ink-muted"><ng-content /></div>
    <footer
      class="flex flex-wrap justify-end gap-2 border-t border-line bg-surface-muted px-6 py-3 empty:hidden [&>*]:contents"
    >
      <ng-content select="[dialogFooter]" />
    </footer>
    @if (closable()) {
      <button
        type="button"
        appIconButton="Close dialog"
        variant="ghost"
        size="sm"
        class="absolute top-4 right-4"
        (click)="dialogRef.close()"
      >
        <ng-icon name="lucideX" aria-hidden="true" />
      </button>
    }
  `,
})
export class DialogLayout {
  protected readonly dialogRef = inject(DialogRef);
  protected readonly titleId =
    inject(DIALOG_TITLE_ID, { optional: true }) ?? uniqueId('dialog-title');
  protected readonly descriptionId =
    inject(DIALOG_DESCRIPTION_ID, { optional: true }) ?? uniqueId('dialog-description');

  readonly heading = input.required<string>();
  readonly description = input<string | null>(null);
  readonly closable = input(true, { transform: booleanAttribute });

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    // Keep aria-describedby only while something in the dialog carries the id.
    afterRenderEffect({
      write: () => {
        this.description();
        const container = host.closest('[role="dialog"], [role="alertdialog"]');
        if (!container) return;
        const described = !!container.querySelector(`[id="${this.descriptionId}"]`);
        if (described) container.setAttribute('aria-describedby', this.descriptionId);
        else if (container.getAttribute('aria-describedby') === this.descriptionId)
          container.removeAttribute('aria-describedby');
      },
    });
  }
}
