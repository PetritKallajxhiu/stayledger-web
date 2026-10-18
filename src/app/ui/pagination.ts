import { Component, computed, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { IconButton } from './button';
import { formatNumber } from './format/numbers';

export interface PageWindow {
  /** Current page after clamping into [1, pageCount]. */
  page: number;
  pageCount: number;
  /** 1-based index of the first and last item shown; 0 when empty. */
  from: number;
  to: number;
  total: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

/** Pure pagination maths for `Paginated<T>` responses (1-based pages). */
export function pageWindow(page: number, pageSize: number, total: number): PageWindow {
  const size = Math.max(1, Math.floor(pageSize));
  const count = Math.max(0, Math.floor(total));
  const pageCount = Math.max(1, Math.ceil(count / size));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  return {
    page: current,
    pageCount,
    from: count ? (current - 1) * size + 1 : 0,
    to: Math.min(current * size, count),
    total: count,
    hasPrevious: current > 1,
    hasNext: current < pageCount,
  };
}

/** "1–25 of 132", or "No results". */
export function pageRangeLabel(window: PageWindow): string {
  if (!window.total) return 'No results';
  return `${formatNumber(window.from)}–${formatNumber(window.to)} of ${formatNumber(window.total)}`;
}

/**
 * Previous/next pagination for tables. Emits the requested page; the page
 * owns the query state (usually in the URL).
 *
 * ```html
 * <app-pagination [page]="res.page" [pageSize]="res.pageSize" [total]="res.total" (pageChange)="goTo($event)" />
 * ```
 */
@Component({
  selector: 'app-pagination',
  imports: [IconButton, NgIcon],
  host: { class: 'flex items-center justify-between gap-4 px-4 py-3' },
  template: `
    <p class="text-caption text-ink-muted tabular-nums" aria-live="polite">{{ label() }}</p>
    <nav aria-label="Pagination" class="flex items-center gap-1">
      <button
        type="button"
        appIconButton="Previous page"
        size="sm"
        [attr.aria-disabled]="!window().hasPrevious"
        (click)="go(window().page - 1, window().hasPrevious)"
      >
        <ng-icon name="lucideChevronLeft" aria-hidden="true" />
      </button>
      <span class="px-2 text-caption text-ink-muted tabular-nums"
        >Page {{ window().page }} of {{ window().pageCount }}</span
      >
      <button
        type="button"
        appIconButton="Next page"
        size="sm"
        [attr.aria-disabled]="!window().hasNext"
        (click)="go(window().page + 1, window().hasNext)"
      >
        <ng-icon name="lucideChevronRight" aria-hidden="true" />
      </button>
    </nav>
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly window = computed(() =>
    pageWindow(this.page(), this.pageSize(), this.total()),
  );
  protected readonly label = computed(() => pageRangeLabel(this.window()));

  protected go(page: number, allowed: boolean): void {
    if (allowed) this.pageChange.emit(page);
  }
}
