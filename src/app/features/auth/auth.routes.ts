import type { Routes } from '@angular/router';
import { guestGuard } from '../../core/auth/guards';
import { AuthLayout } from './auth-layout';

/**
 * Mounted at '' next to the marketing site: a componentful layout route with
 * children, so any path that is not one of these falls through to the next
 * top-level route (the app, then not-found).
 */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayout,
    children: [
      {
        path: 'signin',
        title: 'Sign in',
        canActivate: [guestGuard],
        loadComponent: () => import('./signin').then((m) => m.SignIn),
      },
      {
        path: 'signup',
        title: 'Create your account',
        canActivate: [guestGuard],
        loadComponent: () => import('./signup').then((m) => m.SignUp),
      },
      {
        path: 'verify-email',
        title: 'Confirm your email',
        loadComponent: () => import('./verify-email').then((m) => m.VerifyEmail),
      },
      {
        path: 'forgot-password',
        title: 'Reset your password',
        canActivate: [guestGuard],
        loadComponent: () => import('./forgot-password').then((m) => m.ForgotPassword),
      },
      {
        path: 'reset-password',
        title: 'Choose a new password',
        loadComponent: () => import('./reset-password').then((m) => m.ResetPassword),
      },
      {
        path: 'invite/:token',
        title: 'Invitation',
        loadComponent: () => import('./invitation').then((m) => m.Invitation),
      },
    ],
  },
];
