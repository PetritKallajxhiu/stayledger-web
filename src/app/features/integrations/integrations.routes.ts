import type { Routes } from '@angular/router';

export const INTEGRATIONS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./integrations-layout').then((m) => m.IntegrationsLayout),
    children: [
      {
        path: '',
        title: 'Integrations',
        loadComponent: () =>
          import('./connections/integration-connections').then((m) => m.IntegrationConnections),
      },
      {
        path: 'history',
        title: 'Sync history',
        loadComponent: () => import('./history/sync-history').then((m) => m.SyncHistory),
      },
      {
        path: 'providers',
        title: 'Providers',
        loadComponent: () => import('./providers/providers').then((m) => m.Providers),
      },
    ],
  },
];
