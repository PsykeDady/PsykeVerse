import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { ContentService } from './data/content.service';
import { indexedListPaths } from './data/list-paths';
import { SOURCES } from './data/sources';

const signal = () => AbortSignal.timeout(15000);

// Pagine generate durante la build. Gli altri percorsi usano la shell 404.html,
// nella quale il router del browser mostra la pagina "non trovata".
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'github', renderMode: RenderMode.Prerender },
  { path: 'github/list', renderMode: RenderMode.Prerender },
  { path: 'blog', renderMode: RenderMode.Prerender },
  { path: 'blog/list', renderMode: RenderMode.Prerender },
  {
    path: 'blog/list/:lang',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () =>
      indexedListPaths('blog').map((path) => ({ lang: path.split('/').at(-1)! })),
  },
  { path: 'hobby', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'third-party', renderMode: RenderMode.Prerender },
  {
    path: 'raccolte/:id',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () => Object.keys(SOURCES).map((id) => ({ id })),
  },
  {
    path: 'hobby/:id',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () => {
      const categories = await inject(ContentService).hobbies(signal());
      return categories.filter(({ items }) => items).map(({ id }) => ({ id }));
    },
  },
  {
    path: 'blog/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.None,
    getPrerenderParams: async () => {
      const posts = await inject(ContentService).posts(signal());
      return posts.map(({ slug }) => ({ slug }));
    },
  },
  { path: '**', renderMode: RenderMode.Client },
];
