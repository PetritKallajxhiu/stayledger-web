import { Component, computed, ElementRef, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import type { Reservation } from '@stayledger/contracts';
import { TableScroll } from '../../ui/table';
import { type CalendarDay, monthSpans, type Placement, type TimelineRow } from './calendar-layout';

const BAR_SELECTOR = 'button.bar';

/**
 * The multi-property timeline: a sticky header with months, day numbers and
 * weekday initials, then one row per property whose bars sit on a two
 * columns-per-day grid. Every bar is a button with a full description;
 * Tab follows check-in order, and the arrow keys move between bars (left
 * and right within a property, up and down to the nearest bar of the
 * neighbouring property; Home and End jump to the ends of a row).
 */
@Component({
  selector: 'app-calendar-timeline',
  imports: [NgIcon, RouterLink, TableScroll],
  styleUrl: './calendar-timeline.css',
  host: { class: 'block', '(keydown)': 'onKeydown($event)' },
  template: `
    <app-table-scroll
      label="Calendar timeline"
      class="max-h-[max(26rem,calc(100dvh-17rem))] overflow-auto"
    >
      <div class="timeline" [style.--halves]="days().length * 2" [attr.data-zoom]="days().length">
        <div class="head" aria-hidden="true">
          <div class="corner">Property</div>
          @for (month of months(); track month.key) {
            <div class="month" [style.grid-column]="dayColumns(month.startIndex, month.span)">
              <span>{{ month.span < 5 ? month.shortLabel : month.label }}</span>
            </div>
          }
          @for (day of days(); track day.date) {
            <div
              class="day"
              [class.is-weekend]="day.isWeekend"
              [class.is-today]="day.isToday"
              [class.is-month-start]="day.isMonthStart"
              [style.grid-column]="dayColumns(day.index, 1)"
              [attr.title]="day.weekdayName"
            >
              <span>{{ day.weekdayInitial }}</span>
              <span class="date">{{ day.dayOfMonth }}</span>
            </div>
          }
        </div>

        <div class="body">
          <div class="bg" aria-hidden="true">
            @for (day of days(); track day.date) {
              <span
                [class.is-weekend]="day.isWeekend"
                [class.is-today]="day.isToday"
                [class.is-month-start]="day.isMonthStart"
                [style.grid-column]="dayColumns(day.index, 1)"
              ></span>
            }
          </div>
          <p class="sr-only">
            Each stay is a button. Use the arrow keys to move between stays, and Enter to open one.
          </p>
          <ul class="rows" role="list">
            @for (row of rows(); track row.property.id) {
              <li class="row" [style.--lanes]="row.laneCount" data-row>
                <div class="label">
                  <span
                    class="size-2 shrink-0 rounded-full"
                    [style.background-color]="row.property.color"
                    aria-hidden="true"
                  ></span>
                  <a
                    class="min-w-0 truncate rounded-sm text-caption font-medium text-ink hover:underline"
                    [routerLink]="['/app', orgId(), 'properties', row.property.id]"
                    [attr.title]="row.property.name"
                  >
                    {{ row.property.nickname || row.property.name }}
                    @if (row.property.nickname) {
                      <span class="sr-only">({{ row.property.name }})</span>
                    }
                  </a>
                  <span class="sr-only">{{ entryCount(row) }}</span>
                </div>
                @for (bar of row.bars; track bar.entry.id) {
                  <button
                    type="button"
                    class="bar"
                    [style.grid-column]="barColumns(bar.placement)"
                    [style.grid-row]="bar.lane + 1"
                    [style.--bar]="bar.color"
                    [attr.data-kind]="bar.entry.kind"
                    [attr.data-tentative]="bar.entry.status === 'tentative' ? '' : null"
                    [attr.data-echo]="bar.entry.echo ? '' : null"
                    [attr.data-conflict]="bar.hasConflict ? '' : null"
                    [attr.data-clipped-start]="bar.placement.clippedStart ? '' : null"
                    [attr.data-clipped-end]="bar.placement.clippedEnd ? '' : null"
                    [attr.data-start]="bar.placement.startLine"
                    [attr.aria-label]="bar.ariaLabel"
                    [attr.title]="bar.ariaLabel"
                    (click)="selected.emit(bar.entry)"
                  >
                    @if (bar.placement.clippedStart) {
                      <ng-icon name="lucideChevronLeft" aria-hidden="true" />
                    }
                    <span class="bar-text">{{ bar.label }}</span>
                    @if (bar.placement.clippedEnd) {
                      <ng-icon name="lucideChevronRight" class="ml-auto" aria-hidden="true" />
                    }
                  </button>
                }
                @for (mark of row.conflicts; track mark.conflict.id) {
                  <span
                    class="conflict"
                    [style.grid-column]="barColumns(mark.placement)"
                    aria-hidden="true"
                  ></span>
                }
              </li>
            }
          </ul>
        </div>
      </div>
    </app-table-scroll>
  `,
})
export class CalendarTimeline {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly orgId = input.required<string>();
  readonly days = input.required<readonly CalendarDay[]>();
  readonly rows = input.required<readonly TimelineRow[]>();
  readonly selected = output<Reservation>();

  protected readonly months = computed(() => monthSpans(this.days()));

  /** Grid columns of `span` days from day `index` (column 1 is the property label). */
  protected dayColumns(index: number, span: number): string {
    return `${2 * index + 2} / span ${2 * span}`;
  }

  /** Grid columns of a placed range, offset past the label column. */
  protected barColumns(placement: Placement): string {
    return `${placement.startLine + 1} / ${placement.endLine + 1}`;
  }

  protected entryCount(row: TimelineRow): string {
    const count = row.bars.length;
    if (!count) return ', nothing in this period';
    return count === 1 ? ', 1 entry' : `, ${count} entries`;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const bar = event.target instanceof HTMLElement ? event.target.closest(BAR_SELECTOR) : null;
    const row = bar?.closest('[data-row]');
    if (!(bar instanceof HTMLElement) || !row) return;
    const next = this.nextBar(event.key, bar, row);
    if (!next) return;
    event.preventDefault();
    next.focus();
  }

  private nextBar(key: string, bar: HTMLElement, row: Element): HTMLElement | undefined {
    const bars = Array.from(row.querySelectorAll<HTMLElement>(BAR_SELECTOR));
    const index = bars.indexOf(bar);
    switch (key) {
      case 'ArrowRight':
        return bars[index + 1];
      case 'ArrowLeft':
        return bars[index - 1];
      case 'Home':
        return bars[0];
      case 'End':
        return bars.at(-1);
      case 'ArrowDown':
      case 'ArrowUp':
        return this.nearestInNextRow(
          row,
          Number(bar.dataset['start']),
          key === 'ArrowDown' ? 1 : -1,
        );
      default:
        return undefined;
    }
  }

  /** The bar closest in time in the next row (in `direction`) that has any bars. */
  private nearestInNextRow(
    row: Element,
    start: number,
    direction: 1 | -1,
  ): HTMLElement | undefined {
    const rows = Array.from(this.host.querySelectorAll('[data-row]'));
    for (let i = rows.indexOf(row) + direction; i >= 0 && i < rows.length; i += direction) {
      const candidates = Array.from(rows[i]?.querySelectorAll<HTMLElement>(BAR_SELECTOR) ?? []);
      if (!candidates.length) continue;
      return candidates.reduce((best, candidate) =>
        Math.abs(Number(candidate.dataset['start']) - start) <
        Math.abs(Number(best.dataset['start']) - start)
          ? candidate
          : best,
      );
    }
    return undefined;
  }
}
