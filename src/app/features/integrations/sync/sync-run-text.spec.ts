import { SYNC_ERROR_HELP, type SyncRunStats } from '@stayledger/contracts';
import { describeSyncRun, formatDuration, syncErrorText, syncStatsText } from './sync-run-text';

const STATS: SyncRunStats = {
  events: 14,
  added: 2,
  updated: 1,
  cancelled: 0,
  unchanged: 11,
  ignored: 0,
};

describe('sync run text', () => {
  it('summarises what a run changed', () => {
    expect(syncStatsText(STATS)).toBe('2 added, 1 updated, 0 cancelled, 11 unchanged');
  });

  it('formats durations in milliseconds or seconds', () => {
    expect(formatDuration(340)).toBe('340 ms');
    expect(formatDuration(1240)).toBe('1.2 s');
    expect(formatDuration(23_400)).toBe('23 s');
  });

  it('adds the HTTP status to the actionable error help', () => {
    expect(syncErrorText({ code: 'http_not_found', message: '', at: '', httpStatus: 404 })).toBe(
      `${SYNC_ERROR_HELP.http_not_found} (HTTP 404)`,
    );
    expect(syncErrorText({ code: 'timeout', message: '', at: '' })).toBe(SYNC_ERROR_HELP.timeout);
  });

  it('describes each outcome of "Sync now" for a toast', () => {
    expect(
      describeSyncRun({ status: 'success', stats: STATS, error: null, channel: 'airbnb' }),
    ).toEqual({
      tone: 'success',
      title: 'Calendar synced',
      message: '14 entries read: 2 added, 1 updated, 0 cancelled, 11 unchanged.',
    });
    expect(
      describeSyncRun({ status: 'not_modified', stats: STATS, error: null, channel: 'vrbo' })
        .message,
    ).toBe('Vrbo reported no changes since the last sync.');
    expect(
      describeSyncRun({ status: 'held_back', stats: STATS, error: null, channel: 'booking_com' }),
    ).toMatchObject({ tone: 'info', title: 'Synced, removals held back' });
    expect(
      describeSyncRun({
        status: 'failed',
        stats: STATS,
        error: { code: 'http_unauthorized', message: '', at: '', httpStatus: 401 },
        channel: 'airbnb',
      }),
    ).toEqual({
      tone: 'error',
      title: 'Sync failed',
      message: `${SYNC_ERROR_HELP.http_unauthorized} (HTTP 401)`,
    });
  });
});
