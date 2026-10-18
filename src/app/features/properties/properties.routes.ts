import type { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/guards';

export const PROPERTIES_ROUTES: Routes = [
  {
    path: '',
    title: 'Properties',
    loadComponent: () => import('./list/property-list').then((m) => m.PropertyList),
  },
  {
    path: 'new',
    title: 'Add property',
    canActivate: [permissionGuard('properties:write')],
    loadComponent: () => import('./new/new-property').then((m) => m.NewProperty),
  },
  {
    path: ':propertyId',
    loadComponent: () => import('./detail/property-detail').then((m) => m.PropertyDetail),
    children: [
      {
        path: '',
        title: 'Property',
        loadComponent: () =>
          import('./detail/overview/property-overview').then((m) => m.PropertyOverview),
      },
      {
        path: 'calendars',
        title: 'Property calendars',
        loadComponent: () =>
          import('./detail/calendars/property-calendars').then((m) => m.PropertyCalendars),
      },
      {
        path: 'compliance',
        title: 'Property compliance',
        loadComponent: () =>
          import('./detail/compliance/property-compliance').then((m) => m.PropertyCompliance),
      },
    ],
  },
];
