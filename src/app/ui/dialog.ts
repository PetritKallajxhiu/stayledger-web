import { Dialog, type DialogRef } from '@angular/cdk/dialog';
import { createGlobalPositionStrategy } from '@angular/cdk/overlay';
import type { ComponentType } from '@angular/cdk/portal';
import { inject, Injector, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialog, type ConfirmOptions } from './confirm-dialog';
import { DIALOG_DESCRIPTION_ID, DIALOG_TITLE_ID } from './dialog-layout';
import { uniqueId } from './id';

export type DialogSize = 'sm' | 'md' | 'lg';

export interface DialogOptions<D> {
  data?: D;
  size?: DialogSize;
  /** Keep the dialog open on Esc and backdrop clicks (e.g. while saving). */
  disableClose?: boolean;
}

export interface DrawerOptions<D> {
  /** Accessible name of the drawer, e.g. "Navigation" or "Reservation details". */
  ariaLabel: string;
  data?: D;
  side?: 'left' | 'right';
  /** CSS width; capped so a strip of the page stays visible. Default 18rem. */
  width?: string;
  disableClose?: boolean;
}

const WIDTHS: Readonly<Record<DialogSize, string>> = { sm: '28rem', md: '34rem', lg: '44rem' };

/**
 * Opens modal dialogs and drawers on the CDK Dialog: focus is trapped and
 * restored, Esc and the backdrop close them. Dialogs are labelled by their
 * DialogLayout heading and described by its description (or by the element
 * carrying `DIALOG_DESCRIPTION_ID`). Components read their data with
 * `inject(DIALOG_DATA)` and close through `inject(DialogRef).close(result)`.
 */
@Service()
export class DialogService {
  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);

  open<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    options: DialogOptions<D> = {},
  ): DialogRef<R, C> {
    return this.dialog.open<R, D, C>(component, this.config(options));
  }

  /** Resolves `true` only when the user confirms; Esc, backdrop and Cancel resolve `false`. */
  confirm(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean, ConfirmOptions, ConfirmDialog>(ConfirmDialog, {
      ...this.config({ data: options, size: 'sm' }),
      role: 'alertdialog',
    });
    return firstValueFrom(ref.closed).then((result) => result === true);
  }

  /**
   * Full-height modal panel on the left or right edge: mobile navigation,
   * record details beside a list. Same focus, Esc and backdrop behaviour as
   * a dialog; it is named by `ariaLabel`.
   */
  openDrawer<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    options: DrawerOptions<D>,
  ): DialogRef<R, C> {
    const side = options.side ?? 'left';
    const position = createGlobalPositionStrategy(this.injector).top('0');
    return this.dialog.open<R, D, C>(component, {
      data: options.data,
      ariaLabel: options.ariaLabel,
      width: options.width ?? '18rem',
      maxWidth: 'calc(100vw - 3rem)',
      height: '100%',
      panelClass: side === 'right' ? ['ui-drawer-pane', 'ui-drawer-right'] : 'ui-drawer-pane',
      backdropClass: 'ui-backdrop',
      disableClose: options.disableClose ?? false,
      positionStrategy: side === 'right' ? position.right('0') : position.left('0'),
    });
  }

  private config<D>(options: DialogOptions<D>) {
    const titleId = uniqueId('dialog-title');
    const descriptionId = uniqueId('dialog-description');
    return {
      data: options.data,
      width: WIDTHS[options.size ?? 'md'],
      maxWidth: 'calc(100vw - 2rem)',
      maxHeight: 'calc(100dvh - 2rem)',
      panelClass: 'ui-dialog-pane',
      backdropClass: 'ui-backdrop',
      disableClose: options.disableClose ?? false,
      ariaLabelledBy: titleId,
      // Set up front so it is in place when focus enters; DialogLayout drops it if nothing carries the id.
      ariaDescribedBy: descriptionId,
      providers: [
        { provide: DIALOG_TITLE_ID, useValue: titleId },
        { provide: DIALOG_DESCRIPTION_ID, useValue: descriptionId },
      ],
    };
  }
}
