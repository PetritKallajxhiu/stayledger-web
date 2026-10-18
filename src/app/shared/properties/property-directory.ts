import { MAX_PAGE_SIZE, type Property, type PropertyStatus } from '@stayledger/contracts';
import type { PropertiesApi } from '../../core/data/properties-api';

/** Upper bound on pages fetched per status, so a misbehaving API can never loop forever. */
const MAX_PAGES = 50;

async function loadStatus(
  api: PropertiesApi,
  orgId: string,
  status: PropertyStatus,
): Promise<Property[]> {
  const items: Property[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await api.list(orgId, {
      status,
      page,
      pageSize: MAX_PAGE_SIZE,
      sort: 'name',
    });
    items.push(...result.items);
    if (!result.items.length || items.length >= result.total) break;
  }
  return items;
}

/**
 * Every property of the workspace, sorted by name (active first, then
 * archived when asked). Used to join property names onto lists that only
 * carry a `propertyId`, and by PropertySelect.
 */
export async function loadAllProperties(
  api: PropertiesApi,
  orgId: string,
  options: { includeArchived?: boolean } = {},
): Promise<Property[]> {
  const [active, archived] = await Promise.all([
    loadStatus(api, orgId, 'active'),
    options.includeArchived ? loadStatus(api, orgId, 'archived') : Promise.resolve([]),
  ]);
  return [...active, ...archived];
}

/** Lookup by id for joining names onto other records. */
export function indexProperties(properties: readonly Property[]): ReadonlyMap<string, Property> {
  return new Map(properties.map((property) => [property.id, property]));
}

/** "Canal 2B" when a nickname exists, otherwise the full name. */
export function propertyShortName(property: Pick<Property, 'name' | 'nickname'>): string {
  return property.nickname?.trim() || property.name;
}
