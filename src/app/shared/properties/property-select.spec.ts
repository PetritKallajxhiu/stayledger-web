import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Paginated, Property, PropertyListQuery } from '@stayledger/contracts';
import { PropertiesApi } from '../../core/data/properties-api';
import { OrgContext } from '../../core/org/org-context';
import { Field } from '../../ui/field';
import { provideAppIcons } from '../../ui/icons';
import { loadAllProperties } from './property-directory';
import { PropertySelect } from './property-select';

function property(id: string, name: string, status: Property['status'] = 'active'): Property {
  return { id, name, status } as Property;
}

const ACTIVE = [property('p1', 'Canal 2B'), property('p2', 'Shoreditch Loft')];
const ARCHIVED = [property('p3', 'Old Barn', 'archived')];

function fakeApi() {
  return {
    list: vi.fn((_orgId: string, query: PropertyListQuery): Promise<Paginated<Property>> => {
      const items = query.status === 'archived' ? ARCHIVED : ACTIVE;
      return Promise.resolve({ items, page: 1, pageSize: 100, total: items.length });
    }),
  };
}

@Component({
  imports: [Field, PropertySelect, ReactiveFormsModule],
  template: `
    <app-field label="Property">
      <app-property-select
        [formControl]="control"
        [allowEmpty]="allowEmpty()"
        [includeArchived]="includeArchived()"
      />
    </app-field>
  `,
})
class Host {
  readonly control = new FormControl<string | null>(null);
  readonly allowEmpty = signal(true);
  readonly includeArchived = signal(false);
}

async function render(configure: (host: Host) => void = () => undefined) {
  TestBed.configureTestingModule({
    providers: [
      provideAppIcons(),
      { provide: PropertiesApi, useValue: fakeApi() },
      { provide: OrgContext, useValue: { orgId: signal('org1') } },
    ],
  });
  const fixture = TestBed.createComponent(Host);
  configure(fixture.componentInstance);
  await fixture.whenStable();
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;
  return {
    fixture,
    host: fixture.componentInstance,
    select: element.querySelector('select')!,
    element,
  };
}

describe('PropertySelect', () => {
  it('lists active properties after an "All properties" choice, labelled by its field', async () => {
    const { select, element } = await render();
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
      'All properties',
      'Canal 2B',
      'Shoreditch Loft',
    ]);
    expect(element.querySelector('label')?.getAttribute('for')).toBe(select.id);
  });

  it('writes and reads property ids through the bound control', async () => {
    const { select, host, fixture } = await render();
    host.control.setValue('p2');
    await fixture.whenStable();
    expect(select.options[select.selectedIndex]?.textContent?.trim()).toBe('Shoreditch Loft');

    select.selectedIndex = 1;
    select.dispatchEvent(new Event('change'));
    expect(host.control.value).toBe('p1');

    select.selectedIndex = 0;
    select.dispatchEvent(new Event('change'));
    expect(host.control.value).toBeNull();
  });

  it('groups archived properties when asked to include them', async () => {
    const { element } = await render((host) => host.includeArchived.set(true));
    const group = element.querySelector('optgroup');
    expect(group?.getAttribute('label')).toBe('Archived');
    expect(group?.textContent).toContain('Old Barn');
  });

  it('asks for a choice and shows the bound control’s errors when a property is required', async () => {
    const { element, host, fixture, select } = await render((h) => {
      h.allowEmpty.set(false);
      h.control.addValidators(Validators.required);
      h.control.updateValueAndValidity();
    });
    expect(select.options[0]?.textContent?.trim()).toBe('Choose a property');
    expect(select.options[0]?.disabled).toBe(true);
    expect(element.querySelector('label')?.textContent).toContain('*');

    host.control.markAsTouched();
    await fixture.whenStable();
    await fixture.whenStable();
    expect(select.getAttribute('aria-invalid')).toBe('true');
    expect(element.textContent).toContain('This field is required.');
  });

  it('pages through every property of the workspace', async () => {
    const api = {
      list: vi.fn((_orgId: string, query: PropertyListQuery) =>
        Promise.resolve({
          items: [property(`p${query.page}`, `Home ${query.page}`)],
          page: query.page ?? 1,
          pageSize: 1,
          total: 3,
        }),
      ),
    };
    const all = await loadAllProperties(api as unknown as PropertiesApi, 'org1');
    expect(all.map((p) => p.name)).toEqual(['Home 1', 'Home 2', 'Home 3']);
    expect(api.list).toHaveBeenCalledTimes(3);
  });
});
