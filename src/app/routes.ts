import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router, Routes } from '@angular/router';
import { listLanguage, listPath } from './data/list-paths';
import { getSection } from './data/sections';
import { editorRoutes } from './editor/editor.routes';

// I vecchi link ?mode=list portano alla pagina propria della lista.
const redirectList = (id: string): CanActivateFn => (route) => {
  if (route.queryParamMap.get('mode') !== 'list') return true;
  return inject(Router).createUrlTree([listPath(id)]);
};

// Una lingua sconosciuta mostra la pagina "non trovata".
const knownLanguage: CanMatchFn = (_, segments) => !!listLanguage(segments.at(-1)?.path);

export const routes: Routes = [
  {
    path: '',
    data: { titleKey: 'meta.home' },
    loadComponent: () => import('./pages/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'raccolte/:id',
    loadComponent: () => import('./pages/collection.component').then((m) => m.CollectionComponent),
  },
  {
    path: 'github',
    canActivate: [redirectList('github')],
    data: { titleKey: getSection('github').titleKey },
    loadComponent: () => import('./pages/projects.component').then((m) => m.ProjectsComponent),
  },
  {
    path: 'github/list',
    data: { titleKey: getSection('github').titleKey, mode: 'list' },
    loadComponent: () => import('./pages/projects.component').then((m) => m.ProjectsComponent),
  },
  {
    path: 'blog',
    canActivate: [redirectList('blog')],
    data: { titleKey: getSection('blog').titleKey },
    loadComponent: () => import('./pages/blog.component').then((m) => m.BlogComponent),
  },
  // Vuoto nel sito pubblicato; deve precedere blog/:slug.
  ...editorRoutes,
  {
    path: 'blog/list',
    data: { titleKey: getSection('blog').titleKey, mode: 'list' },
    loadComponent: () => import('./pages/blog.component').then((m) => m.BlogComponent),
  },
  {
    path: 'blog/list/:lang',
    canMatch: [knownLanguage],
    data: { titleKey: getSection('blog').titleKey, mode: 'list' },
    loadComponent: () => import('./pages/blog.component').then((m) => m.BlogComponent),
  },
  {
    path: 'blog/:slug',
    data: { titleKey: getSection('blog').titleKey },
    loadComponent: () => import('./pages/blog.component').then((m) => m.BlogComponent),
  },
  {
    path: 'hobby',
    data: { titleKey: getSection('hobby').titleKey },
    loadComponent: () => import('./pages/hobby.component').then((m) => m.HobbyComponent),
  },
  {
    path: 'hobby/:id',
    data: { titleKey: getSection('hobby').titleKey },
    loadComponent: () => import('./pages/hobby.component').then((m) => m.HobbyComponent),
  },
  {
    path: 'privacy',
    data: { titleKey: 'privacy.title' },
    loadComponent: () => import('./pages/privacy.component').then((m) => m.PrivacyComponent),
  },
  {
    path: 'third-party',
    data: { titleKey: 'thirdParty.title' },
    loadComponent: () =>
      import('./pages/third-party.component').then((m) => m.ThirdPartyComponent),
  },
  {
    path: '**',
    data: { titleKey: 'meta.notFound' },
    loadComponent: () => import('./pages/not-found.component').then((m) => m.NotFoundComponent),
  },
];
