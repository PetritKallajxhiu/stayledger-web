import { convertToParamMap } from '@angular/router';
import {
  calendarQueryParams,
  fetchRange,
  parseCalendarParams,
  shiftStart,
} from './calendar-params';

const today = '2026-10-18';

describe('parseCalendarParams', () => {
  it('defaults to today, 30 days and all properties', () => {
    expect(parseCalendarParams(convertToParamMap({}), today)).toEqual({
      start: today,
      days: 30,
      propertyId: null,
    });
  });

  it('reads a valid window from the URL', () => {
    expect(
      parseCalendarParams(
        convertToParamMap({ start: '2026-11-02', days: '14', property: 'abc' }),
        today,
      ),
    ).toEqual({ start: '2026-11-02', days: 14, propertyId: 'abc' });
  });

  it('ignores malformed values', () => {
    expect(
      parseCalendarParams(
        convertToParamMap({ start: '2026-02-30', days: '45', property: '  ' }),
        today,
      ),
    ).toEqual({ start: today, days: 30, propertyId: null });
  });
});

describe('calendarQueryParams', () => {
  it('drops defaults so the plain URL means today', () => {
    expect(calendarQueryParams({ start: today, days: 30, propertyId: null }, today)).toEqual({
      start: null,
      days: null,
      property: null,
    });
  });

  it('keeps everything that differs from the defaults', () => {
    expect(calendarQueryParams({ start: '2026-11-02', days: 60, propertyId: 'p1' }, today)).toEqual(
      { start: '2026-11-02', days: 60, property: 'p1' },
    );
  });
});

describe('window maths', () => {
  it('moves by whole windows', () => {
    expect(shiftStart('2026-10-18', 30, 1)).toBe('2026-11-17');
    expect(shiftStart('2026-10-18', 14, -1)).toBe('2026-10-04');
  });

  it('requests one extra day before the window and ends after the last day', () => {
    expect(fetchRange('2026-10-18', 14)).toEqual({ from: '2026-10-17', to: '2026-11-01' });
  });
});
