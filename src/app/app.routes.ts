import type { Routes } from '@angular/router';
import { appEntryGuard, authGuard, orgGuard } from './core/auth/guards';

export const routes: Routes = [
  // Public marketing site (prerendered at build time).
  {
    path: '',
    loadChildren: () => import('./marketing/marketing.routes').then((m) => m.MARKETING_ROUTES),
  },
  // Sign-in, sign-up, email verification, password reset, invitations.
  {
    path: '',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', canActivate: [appEntryGuard], children: [] },
      {
        path: 'onboarding',
        loadChildren: () =>
          import('./features/onboarding/onboarding.routes').then((m) => m.ONBOARDING_ROUTES),
      },
      {
        path: ':orgId',
        canActivate: [orgGuard],
        loadComponent: () => import('./shell/app-shell').then((m) => m.AppShell),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          {
            path: 'dashboard',
            loadChildren: () =>
              import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
          },
          {
            path: 'calendar',
            loadChildren: () =>
              import('./features/calendar/calendar.routes').then((m) => m.CALENDAR_ROUTES),
          },
          {
            path: 'reservations',
            loadChildren: () =>
              import('./features/reservations/reservations.routes').then(
                (m) => m.RESERVATIONS_ROUTES,
              ),
          },
          {
            path: 'properties',
            loadChildren: () =>
              import('./features/properties/properties.routes').then((m) => m.PROPERTIES_ROUTES),
          },
          {
            path: 'integrations',
            loadChildren: () =>
              import('./features/integrations/integrations.routes').then(
                (m) => m.INTEGRATIONS_ROUTES,
              ),
          },
          {
            path: 'compliance',
            loadChildren: () =>
              import('./features/compliance/compliance.routes').then((m) => m.COMPLIANCE_ROUTES),
          },
          {
            path: 'alerts',
            loadChildren: () =>
              import('./features/alerts/alerts.routes').then((m) => m.ALERTS_ROUTES),
          },
          {
            path: 'setup',
            loadChildren: () =>
              import('./features/onboarding/onboarding.routes').then((m) => m.SETUP_ROUTES),
          },
          {
            path: 'settings',
            loadChildren: () =>
              import('./features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
          },
        ],
      },
    ],
  },
  { path: '**', loadComponent: () => import('./marketing/not-found').then((m) => m.NotFound) },
];
