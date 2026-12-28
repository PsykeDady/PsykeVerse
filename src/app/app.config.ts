import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { I18nService } from './i18n/i18n.service';
import { routes } from './routes';

// Configurazione condivisa tra browser e prerendering.
export const appConfig: ApplicationConfig = {
  providers: [
    provideAppInitializer(() => inject(I18nService).load()),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    provideClientHydration(withEventReplay()),
  ],
};
