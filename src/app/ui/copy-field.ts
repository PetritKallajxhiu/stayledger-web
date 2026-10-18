import { Clipboard } from '@angular/cdk/clipboard';
import { booleanAttribute, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { Button } from './button';
import { uniqueId } from './id';

type CopyState = 'idle' | 'copied' | 'failed';

/**
 * Read-only monospace value with a copy button, for export feed URLs and
 * other secrets the user pastes elsewhere. Confirms the copy visually and
 * through a polite live region.
 *
 * ```html
 * <app-copy-field label="Hub link for Airbnb" [value]="feed.url" />
 * ```
 */
@Component({
  selector: 'app-copy-field',
  imports: [Button, NgIcon],
  host: { class: 'block' },
  template: `
    <label
      [for]="inputId"
      class="mb-1.5 block text-sm font-medium text-ink"
      [class.sr-only]="hideLabel()"
      >{{ label() }}</label
    >
    <div class="flex gap-2">
      <input
        [id]="inputId"
        class="ui-input"
        data-mono
        readonly
        spellcheck="false"
        [value]="value()"
        (focus)="selectAll($event)"
      />
      <button type="button" appButton class="w-24" (click)="copy()">
        <ng-icon [name]="state() === 'copied' ? 'lucideCheck' : 'lucideCopy'" aria-hidden="true" />
        {{ state() === 'copied' ? 'Copied' : 'Copy' }}
        <span class="sr-only">{{ label() }}</span>
      </button>
    </div>
    <p
      class="mt-1.5 text-caption text-danger-700"
      [class.sr-only]="state() !== 'failed'"
      aria-live="polite"
    >
      @switch (state()) {
        @case ('copied') {
          Copied to clipboard.
        }
        @case ('failed') {
          Copying failed. Select the text and copy it manually.
        }
      }
    </p>
  `,
})
export class CopyField {
  private readonly clipboard = inject(Clipboard);

  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hideLabel = input(false, { transform: booleanAttribute });

  protected readonly inputId = uniqueId('copy');
  protected readonly state = signal<CopyState>('idle');
  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  protected copy(): void {
    this.state.set(this.clipboard.copy(this.value()) ? 'copied' : 'failed');
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.state.set('idle'), 2500);
  }

  protected selectAll(event: FocusEvent): void {
    (event.target as HTMLInputElement).select();
  }
}
