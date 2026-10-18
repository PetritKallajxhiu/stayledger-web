import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { API_BASE_PATH } from '@stayledger/contracts';
import { catchError, throwError } from 'rxjs';
import { SessionStore } from './session-store';

/** Requests where a 401 is an expected answer rather than an expired session. */
const PUBLIC_AUTH_PATHS = [`${API_BASE_PATH}/auth/`, `${API_BASE_PATH}/invitations/`];

/**
 * When an authenticated API call returns 401, the session has expired or was
 * revoked elsewhere: clear local state and send the user to sign-in.
 */
export const sessionExpiryInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: unknown) => {
      const isExpected = PUBLIC_AUTH_PATHS.some((path) => req.url.startsWith(path));
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isExpected &&
        session.isAuthenticated()
      ) {
        session.markSignedOut();
        void router.navigate(['/signin'], { queryParams: { returnUrl: router.url, expired: 1 } });
      }
      return throwError(() => error);
    }),
  );
};
