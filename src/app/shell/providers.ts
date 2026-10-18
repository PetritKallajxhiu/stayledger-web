import type { EnvironmentProviders, Provider } from '@angular/core';
import { TitleStrategy } from '@angular/router';
import { provideAppIcons } from '../ui/icons';
import { provideToaster } from '../ui/toaster';
import { AppTitleStrategy } from './title-strategy';

/**
 * App-wide UI providers, registered once in app.config.ts: the icon set,
 * the toast outlet (mounted at the end of <body> in the browser) and
 * document titles for every route.
 */
export function provideAppUi(): (Provider | EnvironmentProviders)[] {
  return [
    provideAppIcons(),
    provideToaster(),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
  ];
}
