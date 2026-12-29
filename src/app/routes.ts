import { Routes } from '@angular/router';
import { getSection } from './data/sections';
import { editorRoutes } from './editor/editor.routes';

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
    data: { titleKey: getSection('github').titleKey },
    loadComponent: () => import('./pages/projects.component').then((m) => m.ProjectsComponent),
  },
  {
    path: 'blog',
    data: { titleKey: getSection('blog').titleKey },
    loadComponent: () => import('./pages/blog.component').then((m) => m.BlogComponent),
  },
  // Vuoto nel sito pubblicato; deve precedere blog/:slug.
  ...editorRoutes,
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
    path: '**',
    data: { titleKey: 'meta.notFound' },
    loadComponent: () => import('./pages/not-found.component').then((m) => m.NotFoundComponent),
  },
];
