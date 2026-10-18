import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import {
  CHANNEL_CATALOG,
  type ChannelConnection,
  MANUAL_SYNC_COOLDOWN_SECONDS,
  SYNC_ERROR_HELP,
} from '@stayledger/contracts';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw } from '@ng-icons/lucide';
import { toApiError } from '../../../../core/api/api';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { Badge } from '../../../../ui/badge';
import { Button } from '../../../../ui/button';
import { Callout } from '../../../../ui/callout';
import { ChannelBadge } from '../../../../ui/channel-badge';
import { DialogService } from '../../../../ui/dialog';
import { injectNow } from '../../../../ui/format/now';
import { CountPipe, DateTimePipe, RelativeTimePipe } from '../../../../ui/format/pipes';
import { HealthBadge } from '../../../../ui/health-badge';
import { Menu, type MenuAction } from '../../../../ui/menu';
import { ToastService } from '../../../../ui/toast';
import { describeSyncRun } from '../../../integrations/sync/sync-run-text';
import { RenameConnectionDialog } from './rename-connection-dialog';
import { type ConnectionDialogData, ReplaceLinkDialog } from './replace-link-dialog';
import { SyncHistoryDialog } from './sync-history-dialog';

type Busy = 'sync' | 'pause' | 'remove' | null;

/**
 * One imported calendar: where it comes from, how healthy it is, what went
 * wrong and what to do, plus its actions (sync, pause, history, rename,
 * replace link, remove). Emits the updated connection, or its id once removed.
 */
@Component({
  selector: 'app-connection-card',
  imports: [
    Badge,
    Button,
    Callout,
    ChannelBadge,
    CountPipe,
    DateTimePipe,
    HealthBadge,
    Menu,
    NgIcon,
    RelativeTimePipe,
  ],
  viewProviders: [provideIcons({ lucideRefreshCw })],
  templateUrl: './connection-card.html',
})
export class ConnectionCard {
  private readonly api = inject(ConnectionsApi);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

  readonly connection = input.required<ChannelConnection>();
  readonly orgId = input.required<string>();
  readonly propertyName = input.required<string>();
  readonly timezone = input<string>();
  readonly canWrite = input(false);
  readonly canSync = input(false);
  /** Archived properties cannot resume or sync their calendars. */
  readonly archived = input(false);

  readonly changed = output<ChannelConnection>();
  readonly removed = output<string>();

  protected readonly now = injectNow();
  protected readonly busy = signal<Busy>(null);
  protected readonly coolingDown = signal(false);
  private cooldownTimer: ReturnType<typeof setTimeout> | undefined;

  /** Why "Sync now" cannot run right now, or `null` when it can. */
  protected readonly syncBlocked = computed(() => {
    if (this.archived()) return 'Restore the property to sync its calendars.';
    if (this.connection().paused) return 'Resume syncing to read this calendar again.';
    if (this.coolingDown())
      return `You can sync this calendar again ${MANUAL_SYNC_COOLDOWN_SECONDS} seconds after the last request.`;
    return null;
  });
  protected readonly platform = computed(() => CHANNEL_CATALOG[this.connection().channel]);
  protected readonly title = computed(
    () => this.connection().label ?? `${this.platform().name} calendar`,
  );
  protected readonly errorHelp = computed(() => {
    const error = this.connection().lastError;
    return error ? SYNC_ERROR_HELP[error.code] : null;
  });
  /** The link itself is the problem: offer to replace it right in the error. */
  protected readonly linkBroken = computed(() => {
    const code = this.connection().lastError?.code;
    return code === 'http_unauthorized' || code === 'http_not_found' || code === 'invalid_calendar';
  });
  protected readonly menuItems = computed<MenuAction[]>(() => [
    { id: 'rename', label: 'Rename' },
    ...(this.connection().isDemo ? [] : [{ id: 'replace', label: 'Replace link' }]),
    { id: 'remove', label: 'Remove calendar', tone: 'danger', separatorBefore: true },
  ]);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.cooldownTimer));
  }

  protected async syncNow(): Promise<void> {
    if (this.busy() || this.syncBlocked()) return;
    const connection = this.connection();
    this.busy.set('sync');
    try {
      const run = await this.api.syncNow(this.orgId(), connection.id);
      const outcome = describeSyncRun(run);
      this.toasts.show(outcome.tone, outcome.title, { message: outcome.message });
      this.startCooldown();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === 'rate_limited') {
        this.startCooldown();
        this.toasts.info('This calendar was synced moments ago', { message: apiError.message });
      } else {
        this.toasts.error('Could not sync the calendar', { message: apiError.message });
      }
      this.busy.set(null);
      return;
    }
    await this.refresh(connection.id);
    this.busy.set(null);
  }

  /** Reloads the card after a sync; on failure the next page load shows the new state. */
  private async refresh(connectionId: string): Promise<void> {
    try {
      this.changed.emit(await this.api.get(this.orgId(), connectionId));
    } catch {
      // The sync itself succeeded and was reported; only the refreshed figures are missing.
    }
  }

  protected async togglePause(): Promise<void> {
    if (this.busy()) return;
    const connection = this.connection();
    const paused = !connection.paused;
    this.busy.set('pause');
    try {
      const updated = await this.api.update(this.orgId(), connection.id, { paused });
      this.toasts.success(paused ? 'Syncing paused' : 'Syncing resumed', {
        message: paused
          ? `Entries already imported from ${this.platform().name} stay in place.`
          : `We read the ${this.platform().name} calendar again now.`,
      });
      this.changed.emit(updated);
    } catch (error) {
      this.toasts.error(paused ? 'Could not pause syncing' : 'Could not resume syncing', {
        message: toApiError(error).message,
      });
    } finally {
      this.busy.set(null);
    }
  }

  protected showHistory(): void {
    this.dialogs.open(SyncHistoryDialog, { data: this.dialogData(), size: 'lg' });
  }

  protected onMenu(id: string): void {
    if (id === 'rename') this.openEditor(RenameConnectionDialog, 'Label saved');
    else if (id === 'replace') this.openEditor(ReplaceLinkDialog, 'Calendar link replaced');
    else if (id === 'remove') void this.remove();
  }

  protected replaceLink(): void {
    this.openEditor(ReplaceLinkDialog, 'Calendar link replaced');
  }

  private openEditor(
    component: typeof RenameConnectionDialog | typeof ReplaceLinkDialog,
    successTitle: string,
  ): void {
    const ref = this.dialogs.open<ChannelConnection, ConnectionDialogData>(component, {
      data: this.dialogData(),
      size: 'md',
    });
    ref.closed.subscribe((updated) => {
      if (!updated) return;
      this.toasts.success(successTitle);
      this.changed.emit(updated);
    });
  }

  private async remove(): Promise<void> {
    const connection = this.connection();
    const platform = this.platform().name;
    const confirmed = await this.dialogs.confirm({
      heading: `Remove the ${platform} calendar?`,
      message: `We stop reading this link and remove its current and future imported stays and blocks from ${this.propertyName()}. Past stays and sync history are kept. Nothing changes on ${platform} itself.`,
      confirmLabel: 'Remove calendar',
      tone: 'danger',
    });
    if (!confirmed) return;
    this.busy.set('remove');
    try {
      await this.api.remove(this.orgId(), connection.id);
      this.toasts.success(`${platform} calendar removed`);
      this.removed.emit(connection.id);
    } catch (error) {
      this.toasts.error('Could not remove the calendar', { message: toApiError(error).message });
    } finally {
      this.busy.set(null);
    }
  }

  private startCooldown(): void {
    this.coolingDown.set(true);
    clearTimeout(this.cooldownTimer);
    this.cooldownTimer = setTimeout(
      () => this.coolingDown.set(false),
      MANUAL_SYNC_COOLDOWN_SECONDS * 1000,
    );
  }

  private dialogData(): ConnectionDialogData {
    return { orgId: this.orgId(), connection: this.connection() };
  }
}
