import { TestBed } from '@angular/core/testing';
import { ToastService } from './toast';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => vi.useRealTimers());

  it('shows toasts in order with their tone', () => {
    service.success('Property saved');
    service.error('Could not sign out', { message: 'Check your connection.' });
    expect(service.toasts().map((t) => [t.tone, t.title, t.message])).toEqual([
      ['success', 'Property saved', null],
      ['error', 'Could not sign out', 'Check your connection.'],
    ]);
  });

  it('auto-dismisses after the duration; errors stay longer', () => {
    service.info('Sync started');
    service.error('Sync failed');
    vi.advanceTimersByTime(5000);
    expect(service.toasts().map((t) => t.title)).toEqual(['Sync failed']);
    vi.advanceTimersByTime(5000);
    expect(service.toasts()).toEqual([]);
  });

  it('pauses countdowns and resumes with the remaining time', () => {
    service.success('Copied', { duration: 1000 });
    vi.advanceTimersByTime(600);
    service.pause();
    vi.advanceTimersByTime(5000);
    expect(service.toasts()).toHaveLength(1);
    service.resume();
    vi.advanceTimersByTime(399);
    expect(service.toasts()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(service.toasts()).toEqual([]);
  });

  it('dismisses on demand and keeps at most four toasts', () => {
    const first = service.info('One');
    service.dismiss(first);
    expect(service.toasts()).toEqual([]);

    for (const title of ['A', 'B', 'C', 'D', 'E']) service.info(title);
    expect(service.toasts().map((t) => t.title)).toEqual(['B', 'C', 'D', 'E']);
  });

  it('starts new toasts paused while the toaster is hovered', () => {
    service.pause();
    service.info('Saved', { duration: 1000 });
    vi.advanceTimersByTime(2000);
    expect(service.toasts()).toHaveLength(1);
    service.resume();
    vi.advanceTimersByTime(1000);
    expect(service.toasts()).toEqual([]);
  });
});
