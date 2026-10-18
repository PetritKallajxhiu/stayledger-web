import {
  afterNextRender,
  booleanAttribute,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';

/**
 * Compact data table on a native <table>: 13px, tabular figures, row hover.
 * Right-align numbers with `class="num"` on <th> and <td>. Wrap it in
 * <app-table-scroll> for horizontal scrolling on small screens;
 * `stickyHeader` keeps <thead> visible while the page (or a scroll container
 * with a max height) scrolls, and `stickyFirstColumn` keeps the row labels
 * in view while the other columns scroll sideways.
 *
 * ```html
 * <app-table-scroll label="Reservations">
 *   <table appTable stickyHeader>
 *     <caption class="sr-only">Reservations</caption>
 *     <thead><tr><th scope="col">Guest</th><th scope="col" class="num">Nights</th></tr></thead>
 *     ...
 *   </table>
 * </app-table-scroll>
 * ```
 */
@Directive({
  selector: 'table[appTable]',
  host: {
    class: 'ui-table',
    '[attr.data-sticky]': 'stickyHeader() ? "" : null',
    '[attr.data-sticky-column]': 'stickyFirstColumn() ? "" : null',
    '[attr.data-hover]': 'hover() ? "" : null',
  },
})
export class Table {
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  readonly stickyFirstColumn = input(false, { transform: booleanAttribute });
  readonly hover = input(true, { transform: booleanAttribute });
}

/**
 * Horizontal scroll container for a wide table. While the table overflows
 * it becomes a labelled region in the Tab order (`tabindex="0"`), so
 * keyboard users can scroll it with the arrow keys; when everything fits it
 * adds no extra tab stop. SSR-safe: it measures only in the browser.
 */
@Component({
  selector: 'app-table-scroll',
  host: {
    class: 'ui-table-scroll',
    '[attr.role]': 'scrollable() ? "region" : null',
    '[attr.aria-label]': 'scrollable() ? label() : null',
    '[attr.tabindex]': 'scrollable() ? 0 : null',
  },
  template: '<ng-content />',
})
export class TableScroll {
  /** Names the region, usually the table caption ("Plan comparison"). */
  readonly label = input.required<string>();

  protected readonly scrollable = signal(false);

  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const measure = () => this.scrollable.set(element.scrollWidth > element.clientWidth + 1);
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      if (element.firstElementChild) observer.observe(element.firstElementChild);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
