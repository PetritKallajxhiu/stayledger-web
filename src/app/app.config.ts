import { provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { XSRF_COOKIE, XSRF_HEADER } from '@stayledger/contracts';
import { routes } from './app.routes';
import { sessionExpiryInterceptor } from './core/auth/session-expiry-interceptor';
import { provideAppUi } from './shell/providers';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
    ),
    provideHttpClient(
      withInterceptors([sessionExpiryInterceptor]),
      // The API issues the XSRF cookie; Angular echoes it on mutating same-origin requests.
      withXsrfConfiguration({ cookieName: XSRF_COOKIE, headerName: XSRF_HEADER }),
    ),
    provideClientHydration(),
    provideAppUi(),
  ],
};
