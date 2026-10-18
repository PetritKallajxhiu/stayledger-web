import { convertToParamMap } from '@angular/router';
import {
  clearFilters,
  DEFAULT_FILTERS,
  dateRangeError,
  filtersToListQuery,
  filtersToQueryParams,
  hasActiveFilters,
  parseReservationFilters,
  sameFilters,
  updateFilters,
} from './reservation-filters';

describe('parseReservationFilters', () => {
  it('returns the defaults for an empty URL', () => {
    expect(parseReservationFilters(convertToParamMap({}))).toEqual(DEFAULT_FILTERS);
  });

  it('reads every supported query param', () => {
    expect(
      parseReservationFilters(
        convertToParamMap({
          propertyId: 'p1',
          status: 'tentative',
          kind: 'block',
          source: 'ical',
          channel: 'booking_com',
          from: '2026-11-01',
          to: '2026-12-01',
          search: '  maria ',
          sort: '-checkIn',
          page: '3',
        }),
      ),
    ).toEqual({
      propertyId: 'p1',
      status: 'tentative',
      kind: 'block',
      source: 'ical',
      channel: 'booking_com',
      from: '2026-11-01',
      to: '2026-12-01',
      search: 'maria',
      sort: '-checkIn',
      page: 3,
    });
  });

  it('drops unknown values instead of sending them to the API', () => {
    expect(
      parseReservationFilters(
        convertToParamMap({
          status: 'pending',
          kind: 'stay',
          source: 'api',
          channel: 'craigslist',
          from: '2026-13-01',
          sort: 'price',
          page: '-2',
        }),
      ),
    ).toEqual(DEFAULT_FILTERS);
    expect(parseReservationFilters(convertToParamMap({ channel: 'direct' })).channel).toBe(
      'direct',
    );
  });
});

describe('filtersToQueryParams', () => {
  it('removes defaults from the URL', () => {
    expect(filtersToQueryParams(DEFAULT_FILTERS)).toEqual({
      propertyId: null,
      status: null,
      kind: null,
      source: null,
      channel: null,
      from: null,
      to: null,
      search: null,
      sort: null,
      page: null,
    });
  });

  it('round-trips through the URL', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      status: 'confirmed' as const,
      search: 'ABC',
      sort: '-checkIn' as const,
      page: 2,
    };
    const params = filtersToQueryParams(filters);
    const plain = Object.fromEntries(
      Object.entries(params)
        .filter(([, v]) => v !== null)
        .map(([k, v]) => [k, String(v)]),
    );
    expect(parseReservationFilters(convertToParamMap(plain))).toEqual(filters);
  });
});

describe('filtersToListQuery', () => {
  it('maps filters to the API query with paging and sort', () => {
    expect(
      filtersToListQuery({
        ...DEFAULT_FILTERS,
        propertyId: 'p1',
        source: 'manual',
        from: '2026-11-01',
        to: '2026-12-01',
        page: 2,
      }),
    ).toEqual({
      page: 2,
      pageSize: 25,
      sort: 'checkIn',
      propertyId: 'p1',
      source: 'manual',
      from: '2026-11-01',
      to: '2026-12-01',
    });
  });

  it('leaves out an end date that is not after the start date', () => {
    const filters = { ...DEFAULT_FILTERS, from: '2026-12-01', to: '2026-11-01' };
    expect(dateRangeError(filters)).toBe('The end date must be after the start date.');
    expect(filtersToListQuery(filters)).not.toHaveProperty('to');
  });
});

describe('filter changes', () => {
  it('returns to the first page when a filter changes, but not when paging', () => {
    const onPage3 = { ...DEFAULT_FILTERS, page: 3 };
    expect(updateFilters(onPage3, { status: 'cancelled' }).page).toBe(1);
    expect(updateFilters(onPage3, { page: 4 }).page).toBe(4);
  });

  it('knows when the list is filtered, ignoring sort and page', () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, sort: '-checkIn', page: 2 })).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, search: 'x' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, to: '2026-11-01' })).toBe(true);
  });

  it('clears filters but keeps the sort order', () => {
    expect(clearFilters({ ...DEFAULT_FILTERS, kind: 'block', sort: '-checkIn', page: 4 })).toEqual({
      ...DEFAULT_FILTERS,
      sort: '-checkIn',
    });
  });

  it('compares filters by value', () => {
    expect(sameFilters({ ...DEFAULT_FILTERS }, { ...DEFAULT_FILTERS })).toBe(true);
    expect(sameFilters(DEFAULT_FILTERS, { ...DEFAULT_FILTERS, page: 2 })).toBe(false);
  });
});
