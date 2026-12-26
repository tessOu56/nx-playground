import type { EventDetail } from '@/types';
import { catalogImageSrc, PLACEHOLDER_EVENT_IMAGE } from '@/libs/api/catalog-image';
import { getValidLocale } from '@/libs/constants';
import { SITE_AUTHOR, SITE_NAME } from '@/libs/seo/brand';
import { getDefaultOgImageUrl, toAbsoluteImageUrl } from '@/libs/seo/metadata';
import {
  absoluteLocaleUrl,
  getSiteOrigin,
} from '@/libs/seo/site-origin';

export type JsonLdNode = Record<string, unknown>;

const SCHEMA_ORG_CONTEXT = 'https://schema.org';

export function escapeJsonLdScriptBody(json: string): string {
  return json.replace(/</g, '\\u003c');
}

export function serializeJsonLd(data: JsonLdNode | JsonLdNode[]): string {
  return escapeJsonLdScriptBody(JSON.stringify(data));
}

function authorPerson(): Record<string, unknown> {
  return {
    '@type': 'Person',
    name: SITE_AUTHOR.name,
    sameAs: [SITE_AUTHOR.linkedIn, SITE_AUTHOR.github],
  };
}

export function buildJsonLdWebSite(input: {
  locale: string;
  siteName?: string;
  description: string;
}): JsonLdNode {
  const locale = getValidLocale(input.locale);
  const name = input.siteName ?? SITE_NAME;
  const home = absoluteLocaleUrl(locale, '');
  return {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'WebSite',
    name,
    description: input.description,
    url: home,
    image: getDefaultOgImageUrl(),
    inLanguage: locale,
    author: authorPerson(),
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${absoluteLocaleUrl(locale, '/events')}?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * Schema.org WebApplication — the exhibition portal itself.
 * No aggregateRating, review, install counts, or invented metrics.
 */
export function buildJsonLdWebApplication(input: {
  locale: string;
  siteName?: string;
  description: string;
}): JsonLdNode {
  const locale = getValidLocale(input.locale);
  const name = input.siteName ?? SITE_NAME;
  const home = absoluteLocaleUrl(locale, '');
  return {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'WebApplication',
    name,
    description: input.description,
    url: home,
    image: getDefaultOgImageUrl(),
    applicationCategory: 'TravelApplication',
    operatingSystem: 'Web',
    isAccessibleForFree: true,
    inLanguage: locale,
    author: authorPerson(),
  };
}

export function buildJsonLdCollectionPage(input: {
  canonicalUrl: string;
  title: string;
  description: string;
  locale: string;
}): JsonLdNode {
  const locale = getValidLocale(input.locale);
  return {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'CollectionPage',
    url: input.canonicalUrl,
    name: input.title,
    description: input.description,
    inLanguage: locale,
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: absoluteLocaleUrl(locale, ''),
    },
  };
}

export function buildJsonLdWebPage(input: {
  canonicalUrl: string;
  title: string;
  description: string;
  locale: string;
}): JsonLdNode {
  return {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'WebPage',
    url: input.canonicalUrl,
    name: input.title,
    description: input.description,
    inLanguage: getValidLocale(input.locale),
  };
}

export function buildJsonLdBreadcrumbList(
  items: Array<{ name: string; path: string }>
): JsonLdNode {
  const origin = getSiteOrigin();
  return {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: new URL(item.path, `${origin}/`).toString(),
    })),
  };
}

export function exhibitionSchemaType(
  event: Pick<EventDetail, 'domainKind'>
): 'ExhibitionEvent' | 'Event' {
  if (event.domainKind === 'exhibition' || event.domainKind == null) {
    return 'ExhibitionEvent';
  }
  return 'Event';
}

export function buildJsonLdExhibitionEvent(input: {
  event: EventDetail;
  locale: string;
  canonicalUrl: string;
}): JsonLdNode {
  const { event, canonicalUrl } = input;
  const image = catalogImageSrc(event.image);
  const country =
    event.region === 'TOKYO' ? 'JP' : event.region === 'TAIPEI' ? 'TW' : undefined;
  const node: JsonLdNode = {
    '@context': SCHEMA_ORG_CONTEXT,
    '@type': exhibitionSchemaType(event),
    name: event.title,
    description: event.description || undefined,
    url: canonicalUrl,
    startDate: event.startsAt,
    endDate: event.endsAt,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
  };
  if (image !== PLACEHOLDER_EVENT_IMAGE) {
    node.image = [toAbsoluteImageUrl(image)];
  }
  if (event.location) {
    node.location = {
      '@type': 'Place',
      name: event.location,
      address: country
        ? { '@type': 'PostalAddress', addressCountry: country }
        : undefined,
    };
  }
  if (event.organizerName) {
    node.organizer = { '@type': 'Organization', name: event.organizerName };
  }
  if (event.sourceUrl) {
    node.offers = {
      '@type': 'Offer',
      url: event.sourceUrl,
    };
  }
  return node;
}

export function homeStructuredData(input: {
  locale: string;
  siteName?: string;
  title: string;
  description: string;
}): JsonLdNode[] {
  const locale = getValidLocale(input.locale);
  const canonicalUrl = absoluteLocaleUrl(locale, '');
  return [
    buildJsonLdWebSite({
      locale,
      siteName: input.siteName,
      description: input.description,
    }),
    buildJsonLdWebApplication({
      locale,
      siteName: input.siteName,
      description: input.description,
    }),
    buildJsonLdCollectionPage({
      canonicalUrl,
      title: input.title,
      description: input.description,
      locale,
    }),
  ];
}

export function pageStructuredData(input: {
  locale: string;
  title: string;
  description: string;
  path: string;
  breadcrumbs: Array<{ name: string; path: string }>;
}): JsonLdNode[] {
  const locale = getValidLocale(input.locale);
  const canonicalUrl = absoluteLocaleUrl(locale, input.path);
  return [
    buildJsonLdWebPage({
      canonicalUrl,
      title: input.title,
      description: input.description,
      locale,
    }),
    buildJsonLdBreadcrumbList(input.breadcrumbs),
  ];
}

export function localeLayoutStructuredData(input: {
  locale: string;
  description: string;
}): JsonLdNode[] {
  return [
    buildJsonLdWebSite({
      locale: input.locale,
      description: input.description,
    }),
    buildJsonLdWebApplication({
      locale: input.locale,
      description: input.description,
    }),
  ];
}

export function eventPageStructuredData(input: {
  event: EventDetail;
  locale: string;
  breadcrumbs: Array<{ name: string; path: string }>;
}): JsonLdNode[] {
  const locale = getValidLocale(input.locale);
  const canonicalUrl = absoluteLocaleUrl(locale, `/events/${input.event.id}`);
  return [
    buildJsonLdExhibitionEvent({
      event: input.event,
      locale,
      canonicalUrl,
    }),
    buildJsonLdBreadcrumbList(input.breadcrumbs),
  ];
}

