import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Paginated, Property, PropertyListQuery } from '@stayledger/contracts';
import { PropertiesApi } from '../../../core/data/properties-api';
import { OrgContext } from '../../../core/org/org-context';
import { provideAppIcons } from '../../../ui/icons';
import { PropertyList } from './property-list';

const CANAL = {
  id: 'p1',
  name: 'Canal House',
  nickname: 'Canal 2B',
  address: { line1: null, city: 'Amsterdam', region: null, postalCode: null, country: 'NL' },
  timezone: 'Europe/Amsterdam',
  unitType: 'entire_home',
  color: '#0F766E',
  status: 'active',
  isDemo: false,
  stats: {
    connections: 2,
    syncHealth: 'failing',
    upcomingReservations: 5,
    openConflicts: 1,
    complianceLevel: 'approaching',
  },
} as Property;

async function render(items: Property[], inputs: Record<string, string> = {}, canWrite = true) {
  const list = vi.fn((_orgId: string, query: PropertyListQuery): Promise<Paginated<Property>> =>
    Promise.resolve({ items, page: query.page ?? 1, pageSize: 25, total: items.length }),
  );
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      provideRouter([]),
      { provide: PropertiesApi, useValue: { list } },
      { provide: OrgContext, useValue: { orgId: signal('org1'), can: () => canWrite } },
    ],
  });
  const fixture = TestBed.createComponent(PropertyList);
  for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
  await fixture.whenStable();
  return { element: fixture.nativeElement as HTMLElement, list };
}

describe('PropertyList', () => {
  it('lists properties with their calendars, stays, conflicts and night cap', async () => {
    const { element, list } = await render([CANAL]);
    expect(list).toHaveBeenCalledWith('org1', {
      search: undefined,
      status: 'active',
      page: 1,
      pageSize: 25,
      sort: 'name',
    });
    const row = element.querySelector('tbody tr')!;
    expect(row.querySelector('th')?.textContent).toContain('Canal House');
    expect(row.querySelector('th')?.textContent).toContain('Canal 2B');
    expect(row.textContent).toContain('Amsterdam');
    expect(row.textContent).toContain('Netherlands');
    expect(row.textContent).toContain('Failing');
    expect(row.textContent).toContain('open conflicts');
    expect(row.textContent).toContain('Approaching limit');
    expect(element.textContent).toContain('1–1 of 1');
  });

  it('explains what a property is when there are none yet', async () => {
    const { element } = await render([]);
    expect(element.querySelector('h2')?.textContent).toContain('Add your first property');
    expect(element.textContent).toContain('one rentable unit');
    expect(element.textContent).toContain('one calendar link per platform');
    expect(
      Array.from(element.querySelectorAll('a')).some((a) =>
        a.textContent?.includes('Add your first property'),
      ),
    ).toBe(true);
  });

  it('hides "Add property" from members who cannot create properties', async () => {
    const { element } = await render([], {}, false);
    expect(element.textContent).not.toContain('Add property');
  });

  it('passes search and archived filters from the URL and offers to clear a search', async () => {
    const { element, list } = await render([], { search: ' loft ', status: 'archived', page: '2' });
    expect(list).toHaveBeenCalledWith('org1', {
      search: 'loft',
      status: 'archived',
      page: 2,
      pageSize: 25,
      sort: 'name',
    });
    expect(element.textContent).toContain('No archived properties match “loft”.');
    expect(element.textContent).toContain('Clear search');
  });
});
