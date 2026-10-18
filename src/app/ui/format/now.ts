import { afterNextRender, DestroyRef, inject, type Signal, signal } from '@angular/core';

/**
 * A signal holding the current time, refreshed every `intervalMs` in the
 * browser only (it never ticks during prerendering). Use with the
 * `relativeTime` pipe so "5 min ago" labels stay fresh.
 */
export function injectNow(intervalMs = 30_000): Signal<Date> {
  const now = signal(new Date());
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const timer = setInterval(() => now.set(new Date()), intervalMs);
    destroyRef.onDestroy(() => clearInterval(timer));
  });
  return now.asReadonly();
}
