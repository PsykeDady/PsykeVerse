import type { Routes } from '@angular/router';

// Usato soltanto da npm start, al posto di editor.routes.ts.
export const editorRoutes: Routes = [
  {
    path: 'blog/editor',
    data: { titleKey: 'editor.title' },
    loadComponent: () => import('./editor.component').then((m) => m.EditorComponent),
  },
];
