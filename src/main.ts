import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// I vecchi link con hash (#/percorso) vengono convertiti nel corrispondente percorso.
const legacyHash = window.location.hash;
if (legacyHash.startsWith('#/')) {
  window.history.replaceState(null, '', legacyHash.slice(1));
}

bootstrapApplication(AppComponent, appConfig).catch((error) => {
  console.error(error);
  document.querySelector<HTMLElement>('#translation-loading')?.setAttribute('hidden', '');
  document.querySelector<HTMLElement>('#translation-error')?.removeAttribute('hidden');
  const retry = document.querySelector<HTMLButtonElement>('#translation-retry');
  retry?.removeAttribute('hidden');
  retry?.addEventListener('click', () => location.reload());
});
