import { inject, provideAppInitializer } from '@angular/core';
import { I18nService } from './app/i18n/i18n.service';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/routes';

// I vecchi link con hash (#/percorso) vengono convertiti nel corrispondente percorso.
const legacyHash = window.location.hash;
if (legacyHash.startsWith('#/')) {
  window.history.replaceState(null, '', legacyHash.slice(1));
}

bootstrapApplication(AppComponent, {
  providers: [
    provideAppInitializer(() => inject(I18nService).load()),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
  ],
}).catch((error) => {
  console.error(error);
  document.querySelector<HTMLElement>('#translation-loading')?.setAttribute('hidden', '');
  document.querySelector<HTMLElement>('#translation-error')?.removeAttribute('hidden');
  const retry = document.querySelector<HTMLButtonElement>('#translation-retry');
  retry?.removeAttribute('hidden');
  retry?.addEventListener('click', () => location.reload());
});
