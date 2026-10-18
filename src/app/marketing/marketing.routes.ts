import type { Routes } from '@angular/router';
import { MarketingLayout } from './marketing-layout';

/** Public pages, prerendered at build time (see app.routes.server.ts). */
export const MARKETING_ROUTES: Routes = [
  {
    path: '',
    component: MarketingLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/landing').then((m) => m.Landing),
      },
      { path: 'pricing', loadComponent: () => import('./pages/pricing').then((m) => m.Pricing) },
      {
        path: 'integrations',
        loadComponent: () => import('./pages/integrations').then((m) => m.Integrations),
      },
      { path: 'security', loadComponent: () => import('./pages/security').then((m) => m.Security) },
    ],
  },
];
