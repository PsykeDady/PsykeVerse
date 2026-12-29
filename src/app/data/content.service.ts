import { availablePosts, isPostVisible, ScheduledPostError } from './publication';
import { parseHobbies, type HobbyCategory } from './hobbies';
import { isPlatformServer } from '@angular/common';
import { Injectable, PLATFORM_ID, TransferState, inject, makeStateKey } from '@angular/core';
import { SOURCES } from './sources';
export type { Entry } from './normalize';
import { Entry, normalizeEntries } from './normalize';
export type ArticleLanguage = 'it_IT' | 'en_GB';
export interface Post {
  slug: string;
  title: string;
  date: string;
  summary: string;
  wordCount: number;
  readingMinutes: number;
  language?: ArticleLanguage;
  coverLabel?: string;
  coverCaption?: string;
  dateModified?: string;
  image?: string;
  html?: string;
}
export interface Projects {
  baseUrl: string;
  names: string[];
}
export async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error(`Risposta HTTP ${response.status}`);
  return response.json();
}
@Injectable({ providedIn: 'root' })
export class ContentService {
  private cache = new Map<string, Entry[]>();
  private projectsCache?: Projects;
  private readonly transfer = inject(TransferState);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  // Legge un file del sito. Quelli già usati dal prerendering viaggiano nella
  // pagina: la prima lettura nel browser li riusa, le successive fanno fetch.
  // "publish" riduce ciò che finisce nell'HTML statico.
  private async asset(
    path: string,
    signal: AbortSignal,
    publish: (text: string) => string = (text) => text,
  ): Promise<string> {
    const key = makeStateKey<string>('asset:' + path);
    const transferred = this.transfer.get(key, null);
    if (transferred !== null && !this.server) {
      this.transfer.remove(key);
      return transferred;
    }
    const response = await fetch(path, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    });
    if (!response.ok) throw new Error(`Risposta HTTP ${response.status}`);
    const text = await response.text();
    if (this.server) this.transfer.set(key, publish(text));
    return text;
  }

  async collection(id: string, signal: AbortSignal): Promise<Entry[]> {
    const source = SOURCES[id];
    if (!source) throw new Error('Raccolta inesistente');
    const cached = this.cache.get(id);
    if (cached) return cached;
    const json = (await fetchJson(source.url, signal)) as Record<string, unknown>;
    const rows = json?.[source.key];
    if (!Array.isArray(rows)) throw new Error('Il formato della raccolta è cambiato');
    const entries = normalizeEntries(rows);
    this.cache.set(id, entries);
    return entries;
  }

  // L'indice contenuto nell'HTML statico omette gli articoli programmati:
  // dopo averlo usato serve una seconda lettura per avere l'elenco completo.
  hasPostsSnapshot(): boolean {
    return !this.server && this.transfer.hasKey(makeStateKey<string>('asset:blog/index.json'));
  }

  async posts(signal: AbortSignal): Promise<Post[]> {
    const result = JSON.parse(
      await this.asset('blog/index.json', signal, (text) =>
        JSON.stringify(availablePosts(JSON.parse(text) as Post[])),
      ),
    );
    if (!Array.isArray(result)) throw new Error('Indice blog non valido');
    return result;
  }

  async post(slug: string, signal: AbortSignal): Promise<Post> {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Articolo non trovato');
    const snapshot = this.hasPostsSnapshot();
    let meta = (await this.posts(signal)).find((post) => post.slug === slug);
    if (!meta && snapshot) meta = (await this.posts(signal)).find((post) => post.slug === slug);
    if (!meta) throw new Error('Articolo non trovato');
    if (!isPostVisible(meta)) throw new ScheduledPostError(meta.date);
    return { ...meta, html: await this.asset(`blog/content/${slug}.html`, signal) };
  }

  thirdParty(signal: AbortSignal): Promise<string> {
    return this.asset('legal/third-party.html', signal);
  }

  async hobbies(signal: AbortSignal): Promise<HobbyCategory[]> {
    return parseHobbies(JSON.parse(await this.asset('data/hobbies.json', signal)));
  }

  async projects(signal: AbortSignal): Promise<Projects> {
    if (this.projectsCache) return this.projectsCache;
    const p = JSON.parse(await this.asset('data/projects.json', signal)) as Projects;
    if (
      !/^https:\/\/github\.com\/[a-zA-Z0-9-]+\/?$/.test(p.baseUrl) ||
      !Array.isArray(p.names) ||
      p.names.some((n) => typeof n !== 'string' || !/^[a-zA-Z0-9_.-]+$/.test(n))
    )
      throw new Error('Configurazione progetti non valida');
    this.projectsCache = p;
    return p;
  }
}
