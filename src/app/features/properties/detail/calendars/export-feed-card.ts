import { Component, computed, inject, input, output, signal } from '@angular/core';
import type { BookingChannel, ExportFeed } from '@stayledger/contracts';
import { toApiError } from '../../../../core/api/api';
import { ExportFeedsApi } from '../../../../core/data/channels-api';
import { Badge } from '../../../../ui/badge';
import { Button } from '../../../../ui/button';
import { ChannelBadge } from '../../../../ui/channel-badge';
import { CopyField } from '../../../../ui/copy-field';
import { DialogService } from '../../../../ui/dialog';
import { Field } from '../../../../ui/field';
import { Switch } from '../../../../ui/form-controls';
import { injectNow } from '../../../../ui/format/now';
import { CountPipe, DateTimePipe, RelativeTimePipe } from '../../../../ui/format/pipes';
import { ToastService } from '../../../../ui/toast';
import { destinationInstructions, destinationName } from './export-destinations';

type Busy = 'blocks' | 'regenerate' | 'remove' | null;

/**
 * One hub link: the URL to paste, where to paste it, whether the platform
 * reads it, and its actions. Demo properties' links are samples the API never
 * serves, so they say so instead of asking to be pasted.
 */
@Component({
  selector: 'app-export-feed-card',
  imports: [
    Badge,
    Button,
    ChannelBadge,
    CopyField,
    CountPipe,
    DateTimePipe,
    Field,
    RelativeTimePipe,
    Switch,
  ],
  template: `
    @let f = feed();
    <article class="ui-card">
      <header class="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <h3 class="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          <span class="sr-only">Hub link for</span>
          <app-channel-badge [channel]="channel()" [nullLabel]="name()" />
          @if (demo()) {
            <app-badge tone="info">Demo link</app-badge>
          }
        </h3>
        <p class="text-caption text-ink-subtle">
          @if (demo()) {
            A sample: platforms cannot read the hub links of demo properties.
          } @else if (f.lastAccessedAt; as at) {
            Last read by {{ name() }}
            <span [attr.title]="at | dateTime: timezone()">{{ at | relativeTime: now() }}</span>
            · {{ f.accessCount | count }} {{ f.accessCount === 1 ? 'read' : 'reads' }} so far
          } @else {
            Not read yet: paste the link into {{ name() }} to start.
          }
        </p>
      </header>
      <div class="space-y-4 px-5 py-4">
        @if (f.url; as url) {
          <app-copy-field [label]="'Hub link for ' + name()" [value]="url" />
        } @else {
          <p class="text-sm text-ink-subtle">
            The link itself is only shown to members who manage calendars, because anyone holding it
            can read this home’s availability.
          </p>
        }
        <div class="text-sm">
          <p>
            <span class="font-medium text-ink">Where to paste it:</span>
            {{ instructions().importLocation }}
          </p>
          <p class="mt-1 text-caption text-ink-subtle">{{ instructions().refreshNote }}</p>
          @if (instructions().caveats.length) {
            <ul class="mt-2 list-disc space-y-0.5 pl-4 text-caption text-ink-subtle">
              @for (caveat of instructions().caveats; track caveat) {
                <li>{{ caveat }}</li>
              }
            </ul>
          }
        </div>
        <app-field
          label="Include blocked dates"
          layout="inline"
          hint="Also shares owner stays, maintenance and dates blocked on other platforms, not only bookings."
        >
          <input
            type="checkbox"
            appSwitch
            [checked]="f.includeBlocks"
            [disabled]="!canWrite() || busy() === 'blocks'"
            (change)="setIncludeBlocks($event)"
          />
        </app-field>
      </div>
      @if (canWrite()) {
        <footer class="flex flex-wrap gap-2 border-t border-line px-5 py-3">
          <button
            type="button"
            appButton
            size="sm"
            [loading]="busy() === 'regenerate'"
            (click)="regenerate()"
          >
            Regenerate link
          </button>
          <button
            type="button"
            appButton
            size="sm"
            variant="ghost"
            class="text-danger-700"
            [loading]="busy() === 'remove'"
            (click)="remove()"
          >
            Delete link
          </button>
        </footer>
      }
    </article>
  `,
})
export class ExportFeedCard {
  private readonly api = inject(ExportFeedsApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly feed = input.required<ExportFeed>();
  readonly orgId = input.required<string>();
  readonly canWrite = input(false);
  readonly timezone = input<string>();
  /** The link belongs to a demo property: it only shows what a hub link looks like. */
  readonly demo = input(false);

  readonly changed = output<ExportFeed>();
  readonly removed = output<string>();

  protected readonly now = injectNow();
  protected readonly busy = signal<Busy>(null);
  protected readonly name = computed(() => destinationName(this.feed().destination));
  protected readonly channel = computed<BookingChannel | null>(() => {
    const destination = this.feed().destination;
    return destination === 'any' ? null : destination;
  });
  protected readonly instructions = computed(() =>
    destinationInstructions(this.feed().destination),
  );

  protected async setIncludeBlocks(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const includeBlocks = input.checked;
    this.busy.set('blocks');
    try {
      const updated = await this.api.update(this.orgId(), this.feed().id, { includeBlocks });
      this.toasts.success(includeBlocks ? 'Blocked dates included' : 'Blocked dates left out', {
        message: `${this.name()} sees the change the next time it reads the link.`,
      });
      this.changed.emit(updated);
    } catch (error) {
      input.checked = !includeBlocks;
      this.toasts.error('Could not change the hub link', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }

  protected async regenerate(): Promise<void> {
    if (this.busy()) return;
    const confirmed = await this.dialogs.confirm({
      heading: `Regenerate the hub link for ${this.name()}?`,
      message: `The current link stops working immediately. Until you paste the new link into ${this.name()}, it will not see dates booked elsewhere.`,
      confirmLabel: 'Regenerate link',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('regenerate');
    try {
      const updated = await this.api.regenerate(this.orgId(), this.feed().id);
      this.toasts.success('New hub link created', {
        message: `Copy it and replace the old link in ${this.name()}.`,
      });
      this.changed.emit(updated);
    } catch (error) {
      this.toasts.error('Could not regenerate the link', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }

  protected async remove(): Promise<void> {
    if (this.busy()) return;
    const confirmed = await this.dialogs.confirm({
      heading: `Delete the hub link for ${this.name()}?`,
      message: `The link stops working immediately, so ${this.name()} no longer sees dates booked elsewhere. Remove it from ${this.name()} too, or it may report a broken calendar.`,
      confirmLabel: 'Delete link',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('remove');
    try {
      await this.api.remove(this.orgId(), this.feed().id);
      this.toasts.success('Hub link deleted');
      this.removed.emit(this.feed().id);
    } catch (error) {
      this.toasts.error('Could not delete the link', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }
}
