import { LiveAnnouncer } from '@angular/cdk/a11y';
import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  message: string | null;
}

export interface ToastOptions {
  message?: string;
  /** Milliseconds before auto-dismiss. Errors stay twice as long by default. */
  duration?: number;
}

interface Timer {
  remaining: number;
  startedAt: number;
  handle: ReturnType<typeof setTimeout> | null;
}

const DEFAULT_DURATION = 5000;
const MAX_VISIBLE = 4;

/**
 * Brief, non-blocking confirmation of something that just happened
 * ("Property saved") or failed. Works on every route: <app-toaster> is
 * mounted once at the end of <body> (see `provideToaster()`).
 *
 * Every toast is announced through the CDK LiveAnnouncer, politely or, for
 * errors, assertively. Its live region sits outside the app and is exempt
 * from the `aria-hidden` the CDK puts on the page behind a modal, so toasts
 * raised from dialogs are announced too. Timers pause while the user hovers
 * or focuses the toasts.
 */
@Service()
export class ToastService {
  private readonly announcer = isPlatformBrowser(inject(PLATFORM_ID))
    ? inject(LiveAnnouncer)
    : null;
  private readonly items = signal<readonly Toast[]>([]);
  private readonly timers = new Map<number, Timer>();
  private nextId = 1;
  private paused = false;

  readonly toasts = this.items.asReadonly();

  success(title: string, options?: ToastOptions): number {
    return this.show('success', title, options);
  }

  error(title: string, options?: ToastOptions): number {
    return this.show('error', title, { duration: DEFAULT_DURATION * 2, ...options });
  }

  info(title: string, options?: ToastOptions): number {
    return this.show('info', title, options);
  }

  show(tone: ToastTone, title: string, options: ToastOptions = {}): number {
    const id = this.nextId++;
    const toast: Toast = { id, tone, title, message: options.message ?? null };
    const visible = [...this.items(), toast];
    for (const dropped of visible.slice(0, Math.max(0, visible.length - MAX_VISIBLE)))
      this.clearTimer(dropped.id);
    this.items.set(visible.slice(-MAX_VISIBLE));
    this.timers.set(id, {
      remaining: options.duration ?? DEFAULT_DURATION,
      startedAt: 0,
      handle: null,
    });
    if (!this.paused) this.startTimer(id);
    const spoken = toast.message ? `${toast.title}. ${toast.message}` : toast.title;
    void this.announcer?.announce(spoken, tone === 'error' ? 'assertive' : 'polite');
    return id;
  }

  dismiss(id: number): void {
    this.clearTimer(id);
    this.items.update((items) => items.filter((t) => t.id !== id));
  }

  /** Stops every countdown (pointer or focus inside the toaster). */
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    const now = Date.now();
    for (const timer of this.timers.values()) {
      if (timer.handle === null) continue;
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.remaining = Math.max(0, timer.remaining - (now - timer.startedAt));
    }
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    for (const id of this.timers.keys()) this.startTimer(id);
  }

  private startTimer(id: number): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), timer.remaining);
  }

  private clearTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
