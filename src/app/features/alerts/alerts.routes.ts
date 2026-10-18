import type { Routes } from '@angular/router';

export const ALERTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./alerts-layout').then((m) => m.AlertsLayout),
    children: [
      {
        path: '',
        title: 'Alerts',
        loadComponent: () => import('./alerts-list/alerts-page').then((m) => m.AlertsPage),
      },
      {
        path: 'conflicts',
        title: 'Conflicts',
        loadComponent: () => import('./conflicts/conflicts-page').then((m) => m.ConflictsPage),
      },
      {
        path: 'activity',
        title: 'Activity',
        loadComponent: () => import('./activity/activity-page').then((m) => m.ActivityPage),
      },
    ],
  },
];
