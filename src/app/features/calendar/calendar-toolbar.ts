import { Component, computed, effect, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { addDays } from '@stayledger/contracts';
import { PropertySelect } from '../../shared/properties/property-select';
import { Button, IconButton } from '../../ui/button';
import { Field } from '../../ui/field';
import { formatDateRange } from '../../ui/format/dates';
import { CALENDAR_ZOOMS, type CalendarParams, type CalendarZoom } from './calendar-params';

export type CalendarView = 'timeline' | 'agenda';

/**
 * Window controls: jump to today, move by one window, zoom (14/30/60 days),
 * filter by property and, on small screens, switch to the agenda list. The
 * visible range is the toolbar's heading and is announced when it changes.
 */
@Component({
  selector: 'app-calendar-toolbar',
  imports: [Button, Field, IconButton, NgIcon, PropertySelect, ReactiveFormsModule],
  host: { class: 'flex flex-wrap items-center gap-x-4 gap-y-3' },
  template: `
    <div class="flex items-center gap-1">
      <button type="button" appButton size="sm" (click)="navigate.emit(0)">Today</button>
      <button
        type="button"
        appIconButton="Previous {{ params().days }} days"
        variant="ghost"
        size="sm"
        (click)="navigate.emit(-1)"
      >
        <ng-icon name="lucideChevronLeft" aria-hidden="true" />
      </button>
      <button
        type="button"
        appIconButton="Next {{ params().days }} days"
        variant="ghost"
        size="sm"
        (click)="navigate.emit(1)"
      >
        <ng-icon name="lucideChevronRight" aria-hidden="true" />
      </button>
    </div>

    <h2 class="text-base font-semibold text-ink tabular-nums" aria-live="polite" aria-atomic="true">
      {{ rangeLabel() }}
    </h2>

    <div class="flex w-full flex-wrap items-end gap-x-3 gap-y-2 lg:ml-auto lg:w-auto">
      <fieldset class="ui-segmented">
        <legend class="sr-only">Days shown</legend>
        @for (zoom of zooms; track zoom) {
          <label>
            <input
              type="radio"
              name="calendar-zoom"
              [value]="zoom"
              [checked]="params().days === zoom"
              (change)="zoomChange.emit(zoom)"
            />
            {{ zoom }} days
          </label>
        }
      </fieldset>

      <app-field label="Property" class="min-w-0 flex-1 sm:w-56 sm:flex-none">
        <app-property-select [formControl]="property" />
      </app-field>

      @if (showViewToggle()) {
        <fieldset class="ui-segmented">
          <legend class="sr-only">View</legend>
          <label>
            <input
              type="radio"
              name="calendar-view"
              value="agenda"
              [checked]="view() === 'agenda'"
              (change)="viewChange.emit('agenda')"
            />
            Agenda
          </label>
          <label>
            <input
              type="radio"
              name="calendar-view"
              value="timeline"
              [checked]="view() === 'timeline'"
              (change)="viewChange.emit('timeline')"
            />
            Timeline
          </label>
        </fieldset>
      }
    </div>
  `,
})
export class CalendarToolbar {
  readonly params = input.required<CalendarParams>();
  readonly view = input<CalendarView>('timeline');
  readonly showViewToggle = input(false);

  /** -1 = previous window, 0 = today, 1 = next window. */
  readonly navigate = output<-1 | 0 | 1>();
  readonly zoomChange = output<CalendarZoom>();
  readonly propertyChange = output<string | null>();
  readonly viewChange = output<CalendarView>();

  protected readonly zooms = CALENDAR_ZOOMS;
  protected readonly property = new FormControl<string | null>(null);
  protected readonly rangeLabel = computed(() => {
    const { start, days } = this.params();
    return formatDateRange(start, addDays(start, days - 1));
  });

  constructor() {
    effect(() => this.property.setValue(this.params().propertyId, { emitEvent: false }));
    this.property.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => this.propertyChange.emit(value));
  }
}
