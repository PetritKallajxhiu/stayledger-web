import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import type { ChannelConnection, SyncRun } from '@stayledger/contracts';
import { SYNC_ERROR_HELP } from '@stayledger/contracts';
import { ConnectionsApi } from '../../../../core/data/channels-api';
import { provideAppIcons } from '../../../../ui/icons';
import { ToastService } from '../../../../ui/toast';
import { ConnectionCard } from './connection-card';

const CONNECTION: ChannelConnection = {
  id: 'c1',
  propertyId: 'p1',
  channel: 'airbnb',
  label: 'Whole flat',
  urlHint: 'www.airbnb.com/…/7f3a.ics',
  health: 'failing',
  paused: false,
  isDemo: false,
  lastSyncAt: '2026-10-18T09:00:00.000Z',
  lastSuccessAt: '2026-10-17T09:00:00.000Z',
  nextSyncAt: '2026-10-18T09:30:00.000Z',
  lastError: {
    code: 'http_not_found',
    message: 'Not found',
    at: '2026-10-18T09:00:00.000Z',
    httpStatus: 404,
  },
  consecutiveFailures: 3,
  eventCount: 14,
  createdAt: '2026-09-01T09:00:00.000Z',
};

const RUN = {
  status: 'success',
  channel: 'airbnb',
  stats: { events: 14, added: 2, updated: 1, cancelled: 0, unchanged: 11, ignored: 0 },
  error: null,
} as SyncRun;

async function render(syncNow: () => Promise<SyncRun>) {
  const api = {
    syncNow: vi.fn(syncNow),
    get: vi.fn(() => Promise.resolve({ ...CONNECTION, health: 'healthy', lastError: null })),
  };
  TestBed.configureTestingModule({
    providers: [provideAppIcons(), { provide: ConnectionsApi, useValue: api }],
  });
  const toasts = TestBed.inject(ToastService);
  vi.spyOn(toasts, 'show');
  vi.spyOn(toasts, 'info');
  const fixture = TestBed.createComponent(ConnectionCard);
  fixture.componentRef.setInput('connection', CONNECTION);
  fixture.componentRef.setInput('orgId', 'org1');
  fixture.componentRef.setInput('propertyName', 'Canal 2B');
  fixture.componentRef.setInput('canWrite', true);
  fixture.componentRef.setInput('canSync', true);
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  const syncButton = Array.from(element.querySelectorAll('button')).find((b) =>
    b.textContent?.includes('Sync now'),
  )!;
  return { fixture, element, api, toasts, syncButton };
}

describe('ConnectionCard', () => {
  it('shows the link hint, health and what to do about the last error', async () => {
    const { element } = await render(() => Promise.resolve(RUN));
    expect(element.textContent).toContain('www.airbnb.com/…/7f3a.ics');
    expect(element.textContent).toContain('Whole flat');
    expect(element.textContent).toContain('Failing');
    expect(element.textContent).toContain('Last sync failed · HTTP 404');
    expect(element.textContent).toContain(SYNC_ERROR_HELP.http_not_found);
    expect(element.textContent).toContain('3 failed attempts in a row');
    expect(element.textContent).toContain('Replace link');
  });

  it('reports what a manual sync changed and refreshes the card', async () => {
    const { fixture, syncButton, api, toasts } = await render(() => Promise.resolve(RUN));
    const changed = vi.fn();
    fixture.componentInstance.changed.subscribe(changed);
    syncButton.click();
    await fixture.whenStable();
    expect(api.syncNow).toHaveBeenCalledWith('org1', 'c1');
    expect(toasts.show).toHaveBeenCalledWith('success', 'Calendar synced', {
      message: '14 entries read: 2 added, 1 updated, 0 cancelled, 11 unchanged.',
    });
    expect(changed).toHaveBeenCalledWith(expect.objectContaining({ health: 'healthy' }));
    expect(syncButton.getAttribute('aria-disabled')).toBe('true');
  });

  it('explains the cooldown when the API rate-limits a manual sync', async () => {
    const limited = new HttpErrorResponse({
      status: 429,
      error: {
        type: 'about:blank',
        title: 'Too Many Requests',
        status: 429,
        code: 'rate_limited',
        detail: 'This calendar was synced moments ago. Try again in 42 seconds.',
      },
    });
    const { fixture, element, syncButton, toasts } = await render(() => Promise.reject(limited));
    syncButton.click();
    await fixture.whenStable();
    expect(toasts.info).toHaveBeenCalledWith('This calendar was synced moments ago', {
      message: 'This calendar was synced moments ago. Try again in 42 seconds.',
    });
    expect(syncButton.getAttribute('aria-disabled')).toBe('true');
    const note = element.querySelector(`#${syncButton.getAttribute('aria-describedby')}`);
    expect(note?.textContent).toContain('You can sync this calendar again 60 seconds after');
  });
});
