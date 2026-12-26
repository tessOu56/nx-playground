import { loadFixtureEvents } from '@nx-playground/api-fixtures';

import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/libs/constants';
import { getSiteOrigin } from '@/libs/seo/site-origin';

export type SitemapPath = {
  locale: SupportedLocale;
  /** Locale-neutral path (`''` or `/events`). */
  path: string;
  changeFrequency: 'daily' | 'weekly';
  priority: number;
};

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency: 'daily' | 'weekly';
  priority: number;
}> = [
  { path: '', changeFrequency: 'daily', priority: 1 },
  { path: '/events', changeFrequency: 'daily', priority: 0.9 },
];

export function listPublicCatalogEventIds(): string[] {
  return loadFixtureEvents()
    .filter(event => event.status !== 'draft')
    .map(event => event.id);
}

/** Canonical public HTML paths for sitemap (no query strings, no private routes). */
export function buildSitemapPaths(): SitemapPath[] {
  const eventPaths = listPublicCatalogEventIds().map(id => ({
    path: `/events/${id}`,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));
  const perLocale = [...STATIC_PATHS, ...eventPaths];
  return SUPPORTED_LOCALES.flatMap(locale =>
    perLocale.map(item => ({ locale, ...item }))
  );
}

export function toAbsoluteUrl(
  origin: string,
  locale: string,
  path: string
): string {
  const suffix = !path || path === '/' ? `/${locale}` : `/${locale}${path}`;
  return new URL(suffix, `${origin}/`).toString();
}

export function hreflangLanguages(
  origin: string,
  path: string
): Record<string, string> {
  const languages: Record<string, string> = {
    'x-default': toAbsoluteUrl(origin, DEFAULT_LOCALE, path),
  };
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = toAbsoluteUrl(origin, locale, path);
  }
  return languages;
}

export function sitemapOrigin(): string {
  return getSiteOrigin();
}
