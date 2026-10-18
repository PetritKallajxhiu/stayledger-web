import type { Routes } from '@angular/router';

/** `/app/onboarding`: create the first (or another) workspace, outside the app shell. */
export const ONBOARDING_ROUTES: Routes = [
  {
    path: '',
    title: 'Create a workspace',
    loadComponent: () => import('./create-workspace').then((m) => m.CreateWorkspace),
  },
];

/** `/app/:orgId/setup`: guided setup checklist inside a workspace. */
export const SETUP_ROUTES: Routes = [
  {
    path: '',
    title: 'Setup guide',
    loadComponent: () => import('./setup-guide').then((m) => m.SetupGuide),
  },
];
