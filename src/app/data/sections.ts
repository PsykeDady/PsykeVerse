import type { TranslationKey } from '../i18n/translations';
export interface Section {
  id: string;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  icon: string;
  categoryKey: TranslationKey;
  path?: string;
  url?: string;
  accent: string;
  chooseMode?: boolean;
}
export const SECTIONS: Section[] = [
  {
    id: 'tech',
    titleKey: 'section.tech.title',
    descriptionKey: 'section.tech.description',
    icon: 'pill',
    categoryKey: 'section.tech.category',
    path: '/raccolte/tech',
    accent: 'cyan',
    chooseMode: true,
  },
  {
    id: 'others',
    titleKey: 'section.others.title',
    descriptionKey: 'section.others.description',
    icon: 'cloud-question',
    categoryKey: 'section.others.category',
    path: '/raccolte/others',
    accent: 'purple',
    chooseMode: true,
  },
  {
    id: 'battute',
    titleKey: 'section.battute.title',
    descriptionKey: 'section.battute.description',
    icon: 'mood-xd',
    categoryKey: 'section.battute.category',
    path: '/raccolte/battute',
    accent: 'yellow',
    chooseMode: true,
  },
  {
    id: 'proverbi',
    titleKey: 'section.proverbi.title',
    descriptionKey: 'section.proverbi.description',
    icon: 'server-2',
    categoryKey: 'section.proverbi.category',
    path: '/raccolte/proverbi',
    accent: 'green',
    chooseMode: true,
  },
  {
    id: 'food',
    titleKey: 'section.food.title',
    descriptionKey: 'section.food.description',
    icon: 'apple',
    categoryKey: 'section.food.category',
    path: '/raccolte/food',
    accent: 'orange',
    chooseMode: true,
  },
  {
    id: 'github',
    titleKey: 'section.github.title',
    descriptionKey: 'section.github.description',
    icon: 'mist',
    categoryKey: 'section.github.category',
    path: '/github',
    accent: 'cyan',
    chooseMode: true,
  },
  {
    id: 'blog',
    titleKey: 'section.blog.title',
    descriptionKey: 'section.blog.description',
    icon: 'sketching',
    categoryKey: 'section.blog.category',
    path: '/blog',
    accent: 'purple',
    chooseMode: true,
  },
  {
    id: 'hobby',
    titleKey: 'section.hobby.title',
    descriptionKey: 'section.hobby.description',
    icon: 'device-gamepad',
    categoryKey: 'section.hobby.category',
    path: '/hobby',
    accent: 'yellow',
  },
  {
    id: 'portfolio',
    titleKey: 'section.portfolio.title',
    descriptionKey: 'section.portfolio.description',
    icon: 'file-cv',
    categoryKey: 'section.portfolio.category',
    url: 'https://psykefolio.surge.sh',
    accent: 'green',
  },
  {
    id: 'linuxhub',
    titleKey: 'section.linuxhub.title',
    descriptionKey: 'section.linuxhub.description',
    icon: 'brand-qq',
    categoryKey: 'section.linuxhub.category',
    url: 'https://linuxhub.it',
    accent: 'orange',
  },
];

// Titoli e descrizioni delle pagine arrivano dalla stessa configurazione delle card.
export function getSection(id: string): Section {
  const section = SECTIONS.find((section) => section.id === id);
  if (!section) throw new Error('Sezione sconosciuta: ' + id);
  return section;
}
