import type { Routes } from '@angular/router';
import { SettingsLayout } from './settings-layout';

/** `/app/:orgId/settings/*`. Every page is readable by all roles; write actions follow permissions. */
export const SETTINGS_ROUTES: Routes = [
  {
    path: '',
    component: SettingsLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'account' },
      {
        path: 'organization',
        title: 'Workspace settings',
        loadComponent: () =>
          import('./organization/workspace-settings').then((m) => m.WorkspaceSettings),
      },
      {
        path: 'members',
        title: 'Team',
        loadComponent: () => import('./members/team-settings').then((m) => m.TeamSettings),
      },
      {
        path: 'account',
        title: 'Account settings',
        loadComponent: () => import('./account/account-settings').then((m) => m.AccountSettings),
      },
    ],
  },
];
