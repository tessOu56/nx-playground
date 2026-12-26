import type { Metadata } from 'next';

import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getValidLocale,
  type SupportedLocale,
} from '@/libs/constants';
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_PATH,
  OG_IMAGE_TYPE,
  OG_IMAGE_WIDTH,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
} from '@/libs/seo/brand';
import {
  absoluteLocaleUrl,
  getSiteOrigin,
} from '@/libs/seo/site-origin';

export const PRIVATE_ROBOTS = { index: false, follow: false } as const;
export const FACETED_ROBOTS = { index: false, follow: true } as const;

const OG_LOCALE: Record<SupportedLocale, string> = {
  'zh-TW': 'zh_TW',
  en: 'en_US',
  ja: 'ja_JP',
};

export function ogLocale(locale: string): string {
  return OG_LOCALE[getValidLocale(locale)];
}

export function siteTitle(locale: string | undefined): string {
  return SITE_TITLE[getValidLocale(locale)];
}

export function siteDescription(locale: string | undefined): string {
  return SITE_DESCRIPTION[getValidLocale(locale)];
}

export function getDefaultOgImageUrl(): string {
  return new URL(OG_IMAGE_PATH, `${getSiteOrigin()}/`).toString();
}

export function toAbsoluteImageUrl(url: string): string {
  if (url.startsWith('https://') || url.startsWith('http://')) return url;
  return new URL(url.startsWith('/') ? url : `/${url}`, `${getSiteOrigin()}/`).toString();
}

export function hasNonEmptyQuery(
  searchParams: Record<string, string | string[] | undefined> | undefined
): boolean {
  if (!searchParams) return false;
  return Object.values(searchParams).some(value => {
    if (value == null) return false;
    if (Array.isArray(value)) return value.some(item => item.trim() !== '');
    return value.trim() !== '';
  });
}

export type PortalMetadataInput = {
  locale: string;
  /** Locale-neutral path (`''` or `/events`). Query strings are never canonical. */
  path: string;
  title: string;
  description: string;
  siteName?: string;
  robots?: Metadata['robots'];
  /** Optional extra image; branded 1200×630 PNG remains the primary `og:image`. */
  imageUrl?: string;
  imageAlt?: string;
};

function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {
    'x-default': absoluteLocaleUrl(DEFAULT_LOCALE, path),
  };
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = absoluteLocaleUrl(locale, path);
  }
  return languages;
}

/**
 * Crawler-complete Next.js Metadata: canonical, hreflang, Open Graph, Twitter.
 * `og:image` is always the absolute production PNG.
 */
export function portalMetadata(input: PortalMetadataInput): Metadata {
  const locale = getValidLocale(input.locale);
  const siteName = input.siteName ?? SITE_NAME;
  const canonical = absoluteLocaleUrl(locale, input.path);
  const ogImage = getDefaultOgImageUrl();
  const imageAlt = input.imageAlt ?? `${siteName} — ${input.description}`;
  const localeToken = ogLocale(locale);
  const alternateLocales = SUPPORTED_LOCALES.filter(item => item !== locale).map(
    item => ogLocale(item)
  );

  const ogImages: NonNullable<Metadata['openGraph']>['images'] = [
    {
      url: ogImage,
      secureUrl: ogImage,
      type: OG_IMAGE_TYPE,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      alt: imageAlt,
    },
  ];
  if (input.imageUrl) {
    ogImages.push({
      url: toAbsoluteImageUrl(input.imageUrl),
      alt: input.imageAlt ?? input.title,
    });
  }

  return {
    metadataBase: new URL(getSiteOrigin()),
    title: input.title,
    description: input.description,
    robots: input.robots,
    alternates: {
      canonical,
      languages: languageAlternates(input.path),
    },
    openGraph: {
      type: 'website',
      siteName,
      title: input.title,
      description: input.description,
      url: canonical,
      locale: localeToken,
      alternateLocale: alternateLocales,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description: input.description,
      images: [
        {
          url: ogImage,
          alt: imageAlt,
          width: OG_IMAGE_WIDTH,
          height: OG_IMAGE_HEIGHT,
        },
      ],
    },
  };
}

export function titledPage(siteName: string, pageTitle: string): string {
  if (pageTitle === siteName) return pageTitle;
  return `${pageTitle} · ${siteName}`;
}

export type QueryRecord = Record<string, string | string[] | undefined>;

export async function routeMetadata(input: {
  params: Promise<{ locale: string }>;
  path: string;
  title: string;
  description: string;
  searchParams?: Promise<QueryRecord>;
  robots?: 'public' | 'private' | 'faceted-if-query';
  imageUrl?: string;
  imageAlt?: string;
}): Promise<Metadata> {
  const { locale: raw } = await input.params;
  const locale = getValidLocale(raw);

  let robots: Metadata['robots'];
  if (input.robots === 'private') {
    robots = PRIVATE_ROBOTS;
  } else if (input.robots === 'faceted-if-query' && input.searchParams) {
    const query = await input.searchParams;
    if (hasNonEmptyQuery(query)) robots = FACETED_ROBOTS;
  }

  return portalMetadata({
    locale,
    path: input.path,
    title: input.title,
    description: input.description,
    robots,
    imageUrl: input.imageUrl,
    imageAlt: input.imageAlt,
  });
}

/** @deprecated Use `portalMetadata`. Kept for existing pathname-based callers. */
export function generateMetadata(pathname: string): Metadata {
  const locale = getValidLocale(pathname.split('/').filter(Boolean)[0]);
  return portalMetadata({
    locale,
    path: pathname.replace(new RegExp(`^/${locale}`), '') || '',
    title: siteTitle(locale),
    description: siteDescription(locale),
  });
}

export function generatePageMetadata(pathname: string): Metadata {
  return generateMetadata(pathname);
}
