import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { Button } from './button';
import { DIALOG_DESCRIPTION_ID, DialogLayout } from './dialog-layout';
import { uniqueId } from './id';

export interface ConfirmOptions {
  heading: string;
  /** Explains the consequence; announced as the dialog's description. */
  message: string;
  /** Name the action: "Remove demo data", not "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` for destructive actions. */
  tone?: 'primary' | 'danger';
}

/**
 * Opened by `DialogService.confirm()` as an alertdialog; closes with `true`
 * only when confirmed. First focus lands on Cancel, the safe choice.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [DialogLayout, Button],
  template: `
    <app-dialog-layout [heading]="options.heading" [closable]="false">
      <p [id]="descriptionId">{{ options.message }}</p>
      <div dialogFooter>
        <button type="button" appButton (click)="ref.close(false)">
          {{ options.cancelLabel ?? 'Cancel' }}
        </button>
        <button
          type="button"
          appButton
          [variant]="options.tone === 'danger' ? 'danger' : 'primary'"
          (click)="ref.close(true)"
        >
          {{ options.confirmLabel }}
        </button>
      </div>
    </app-dialog-layout>
  `,
})
export class ConfirmDialog {
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly options = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly descriptionId =
    inject(DIALOG_DESCRIPTION_ID, { optional: true }) ?? uniqueId('dialog-description');
}
