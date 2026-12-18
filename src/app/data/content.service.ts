import { isPostVisible, ScheduledPostError } from './publication';
import { parseHobbies, type HobbyCategory } from './hobbies';
import { Injectable } from '@angular/core';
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

  async posts(signal: AbortSignal): Promise<Post[]> {
    const result = await fetchJson('blog/index.json', signal);
    if (!Array.isArray(result)) throw new Error('Indice blog non valido');
    return result;
  }

  async post(slug: string, signal: AbortSignal): Promise<Post> {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Articolo non trovato');
    const posts = await this.posts(signal);
    const meta = posts.find((post) => post.slug === slug);
    if (!meta) throw new Error('Articolo non trovato');
    if (!isPostVisible(meta)) throw new ScheduledPostError(meta.date);
    const response = await fetch(`blog/content/${slug}.html`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    });
    if (!response.ok) throw new Error(`Risposta HTTP ${response.status}`);
    return { ...meta, html: await response.text() };
  }

  async hobbies(signal: AbortSignal): Promise<HobbyCategory[]> {
    return parseHobbies(await fetchJson('data/hobbies.json', signal));
  }

  async projects(signal: AbortSignal): Promise<Projects> {
    const p = (await fetchJson('data/projects.json', signal)) as Projects;
    if (
      !/^https:\/\/github\.com\/[a-zA-Z0-9-]+\/?$/.test(p.baseUrl) ||
      !Array.isArray(p.names) ||
      p.names.some((n) => typeof n !== 'string' || !/^[a-zA-Z0-9_.-]+$/.test(n))
    )
      throw new Error('Configurazione progetti non valida');
    return p;
  }
}
