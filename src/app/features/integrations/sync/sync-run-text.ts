import {
  channelName,
  SYNC_ERROR_HELP,
  type SyncError,
  type SyncRun,
  type SyncRunStats,
  type SyncRunStatus,
  type SyncTrigger,
} from '@stayledger/contracts';
import type { Tone } from '../../../ui/badge';
import { formatNumber } from '../../../ui/format/numbers';

export interface SyncRunStatusMeta {
  label: string;
  tone: Tone;
}

export const SYNC_RUN_STATUS_META: Readonly<Record<SyncRunStatus, SyncRunStatusMeta>> = {
  success: { label: 'Synced', tone: 'success' },
  not_modified: { label: 'No changes', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'danger' },
  held_back: { label: 'Held back', tone: 'warning' },
};

export const SYNC_TRIGGER_LABELS: Readonly<Record<SyncTrigger, string>> = {
  schedule: 'Scheduled',
  manual: 'Sync now',
  initial: 'First sync',
};

/** "2 added, 1 updated, 0 cancelled, 11 unchanged" */
export function syncStatsText(stats: SyncRunStats): string {
  return [
    `${formatNumber(stats.added)} added`,
    `${formatNumber(stats.updated)} updated`,
    `${formatNumber(stats.cancelled)} cancelled`,
    `${formatNumber(stats.unchanged)} unchanged`,
  ].join(', ');
}

/** "1.2 s", "340 ms" */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${formatNumber(Math.max(0, Math.round(ms)))} ms`;
  const seconds = ms / 1000;
  return `${seconds < 10 ? seconds.toFixed(1) : formatNumber(Math.round(seconds))} s`;
}

/** What went wrong and what to do, with the HTTP status when the platform answered. */
export function syncErrorText(error: SyncError): string {
  const help = SYNC_ERROR_HELP[error.code];
  return error.httpStatus ? `${help} (HTTP ${error.httpStatus})` : help;
}

export interface SyncOutcome {
  tone: 'success' | 'info' | 'error';
  title: string;
  message: string;
}

/** Toast text for the result of a "Sync now" request. */
export function describeSyncRun(
  run: Pick<SyncRun, 'status' | 'stats' | 'error' | 'channel'>,
): SyncOutcome {
  const platform = channelName(run.channel);
  switch (run.status) {
    case 'success':
      return {
        tone: 'success',
        title: 'Calendar synced',
        message: `${formatNumber(run.stats.events)} ${run.stats.events === 1 ? 'entry' : 'entries'} read: ${syncStatsText(run.stats)}.`,
      };
    case 'not_modified':
      return {
        tone: 'success',
        title: 'Calendar is up to date',
        message: `${platform} reported no changes since the last sync.`,
      };
    case 'held_back':
      return {
        tone: 'info',
        title: 'Synced, removals held back',
        message: `The feed suddenly lost most of its future stays, so nothing was removed. Check the listing on ${platform}.`,
      };
    case 'failed':
      return {
        tone: 'error',
        title: 'Sync failed',
        message: run.error
          ? syncErrorText(run.error)
          : 'The platform did not return the calendar. We will retry automatically.',
      };
  }
}
