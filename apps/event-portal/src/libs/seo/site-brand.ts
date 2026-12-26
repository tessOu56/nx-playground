/** User-facing NX Exhibition Portal identity (SEO + chrome). */

import { getValidLocale } from '@/libs/constants';
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
} from '@/libs/seo/brand';
import { getSiteOrigin } from '@/libs/seo/site-origin';

export function portalPublicOrigin(): string {
  return getSiteOrigin();
}

/** @deprecated Use `getSiteOrigin()` / `portalPublicOrigin()`. */
export const PORTAL_PUBLIC_ORIGIN = portalPublicOrigin();

export const PORTAL_BRAND = {
  short: SITE_NAME,
  titleZh: SITE_TITLE['zh-TW'],
  titleEn: SITE_TITLE.en,
  titleJa: SITE_TITLE.ja,
  descriptionZh: SITE_DESCRIPTION['zh-TW'],
  descriptionEn: SITE_DESCRIPTION.en,
  descriptionJa: SITE_DESCRIPTION.ja,
  orgName: SITE_NAME,
  appNameZh: SITE_NAME,
  appNameEn: SITE_NAME,
} as const;

export function portalBrandTitle(locale: string | undefined): string {
  return SITE_TITLE[getValidLocale(locale)];
}

export function portalBrandSuffix(_locale: string | undefined): string {
  return SITE_NAME;
}
