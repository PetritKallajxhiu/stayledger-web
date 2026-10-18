import type { Routes } from '@angular/router';

export const COMPLIANCE_ROUTES: Routes = [
  {
    path: '',
    title: 'Compliance',
    loadComponent: () => import('./compliance-overview').then((m) => m.ComplianceOverview),
  },
];
